import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import { eq } from "drizzle-orm";
import {
  accounts,
  automationRules,
  budgets,
  chatMessages,
  customCategories,
  debts,
  investmentHoldings,
  netWorthSnapshots,
  notifications,
  recurringTransactions,
  savingsGoals,
  transactions,
  userAchievements,
  users,
} from "../src/db/schema";
import { getMonthBounds, shiftMonthKey, toMonthKey } from "../src/lib/dateUtils";

const DEMO_USERS = [
  {
    name: "Amina Rahman",
    email: "demo@easyassets.app",
    password: "EasyAssetsDemo!2026",
  },
  {
    name: "Test User",
    email: "testuser123@gmail.com",
    password: "testuser",
  },
] as const;

async function seedUserDataset(accountDef: (typeof DEMO_USERS)[number]) {
  const [{ getDb }, { hashPassword }, { encryptField }] = await Promise.all([
    import("../src/db"),
    import("../src/lib/crypto/passwords"),
    import("../src/lib/crypto/encryption"),
  ]);
  const db = getDb();
  const DEMO_EMAIL = accountDef.email;
  const DEMO_PASSWORD = accountDef.password;
  console.log(`[seed] Initializing EasyAssets realistic 12-month dataset for ${DEMO_EMAIL}...`);

  const existing = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);
  let userId: number;

  if (existing[0]) {
    userId = existing[0].id;
    const passwordHash = await hashPassword(DEMO_PASSWORD);
    await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
    console.log(`[seed] Refreshing existing demo user (id=${userId})...`);
    await db.delete(transactions).where(eq(transactions.userId, userId));
    await db.delete(accounts).where(eq(accounts.userId, userId));
    await db.delete(budgets).where(eq(budgets.userId, userId));
    await db.delete(savingsGoals).where(eq(savingsGoals.userId, userId));
    await db.delete(netWorthSnapshots).where(eq(netWorthSnapshots.userId, userId));
    await db.delete(recurringTransactions).where(eq(recurringTransactions.userId, userId));
    await db.delete(debts).where(eq(debts.userId, userId));
    await db.delete(investmentHoldings).where(eq(investmentHoldings.userId, userId));
    await db.delete(automationRules).where(eq(automationRules.userId, userId));
    await db.delete(notifications).where(eq(notifications.userId, userId));
    await db.delete(customCategories).where(eq(customCategories.userId, userId));
    await db.delete(userAchievements).where(eq(userAchievements.userId, userId));
    await db.delete(chatMessages).where(eq(chatMessages.userId, userId));
  } else {
    const passwordHash = await hashPassword(DEMO_PASSWORD);
    const inserted = await db
      .insert(users)
      .values({
        name: accountDef.name,
        email: DEMO_EMAIL,
        passwordHash,
        currency: "BDT",
        locale: "en",
        theme: "dark",
      })
      .returning();
    userId = inserted[0].id;
    console.log(`[seed] Created demo user ${DEMO_EMAIL} (id=${userId})`);
  }

  // 1. Accounts (multi-currency: BDT + USD brokerage reserve)
  const insertedAccounts = await db
    .insert(accounts)
    .values([
      {
        userId,
        name: "City Bank Platinum",
        type: "bank",
        currency: "BDT",
        openingBalanceMinor: 35000000,
        currentBalanceMinor: 42500000,
        colorTag: "#136dec",
      },
      {
        userId,
        name: "bKash Merchant & Wallet",
        type: "mobile_wallet",
        currency: "BDT",
        openingBalanceMinor: 3000000,
        currentBalanceMinor: 4850000,
        colorTag: "#10b981",
      },
      {
        userId,
        name: "Household Cash Vault",
        type: "cash",
        currency: "BDT",
        openingBalanceMinor: 2500000,
        currentBalanceMinor: 3200000,
        colorTag: "#FFB800",
      },
      {
        userId,
        name: "Global USD Brokerage",
        type: "investment",
        currency: "USD",
        openingBalanceMinor: 250000,
        currentBalanceMinor: 320000,
        colorTag: "#38bdf8",
      },
    ])
    .returning();

  const bankId = insertedAccounts[0].id;
  const walletId = insertedAccounts[1].id;
  const cashId = insertedAccounts[2].id;
  const usdId = insertedAccounts[3].id;

  // 2. Custom categories across 12 categories
  await db.insert(customCategories).values([
    { userId, name: "Salary", type: "earning", icon: "payments", color: "emerald" },
    { userId, name: "Freelance", type: "earning", icon: "laptop_mac", color: "primary" },
    { userId, name: "Dividends", type: "earning", icon: "trending_up", color: "emerald" },
    { userId, name: "Housing", type: "expense", icon: "home", color: "primary" },
    { userId, name: "Food", type: "expense", icon: "restaurant", color: "amber" },
    { userId, name: "Transport", type: "expense", icon: "directions_car", color: "primary" },
    { userId, name: "Utilities", type: "expense", icon: "bolt", color: "amber" },
    { userId, name: "Shopping", type: "expense", icon: "shopping_bag", color: "rose" },
    { userId, name: "Health", type: "expense", icon: "favorite", color: "rose" },
    { userId, name: "Entertainment", type: "expense", icon: "movie", color: "primary" },
    { userId, name: "Education", type: "expense", icon: "school", color: "emerald" },
    { userId, name: "Travel", type: "expense", icon: "flight", color: "primary" },
  ]);

  // 3. Generate 12 months of realistic transactions across all 12 categories
  const anchorMonth = toMonthKey();
  const txRows: Array<typeof transactions.$inferInsert> = [];

  const templateExpenses: Array<{
    day: number;
    category: string;
    desc: string;
    baseBdt: number;
    accountId: number;
    currency?: string;
    taxSuggested?: number;
  }> = [
    { day: 2, category: "Housing", desc: "Gulshan Apartment Rent & Service", baseBdt: 34000, accountId: bankId },
    { day: 4, category: "Utilities", desc: "DESCO Electricity & WASA", baseBdt: 5400, accountId: walletId },
    { day: 5, category: "Food", desc: "Unimart Weekly Pantry", baseBdt: 6200, accountId: walletId },
    { day: 7, category: "Transport", desc: "Fuel & Uber Commutes", baseBdt: 3400, accountId: walletId },
    { day: 9, category: "Education", desc: "O'Reilly & Technical Books", baseBdt: 45, currency: "USD", accountId: usdId, taxSuggested: 1 },
    { day: 11, category: "Food", desc: "North End Coffee & Team Lunch", baseBdt: 2800, accountId: walletId },
    { day: 13, category: "Utilities", desc: "AmberIT Fibre & Mobile Data", baseBdt: 2600, accountId: bankId },
    { day: 15, category: "Entertainment", desc: "Streaming & Cinema Night", baseBdt: 2100, accountId: walletId },
    { day: 17, category: "Health", desc: "Labaid Pharmacy & Checkup", baseBdt: 3800, accountId: bankId, taxSuggested: 1 },
    { day: 19, category: "Food", desc: "Shwapno Fresh Groceries", baseBdt: 5600, accountId: cashId },
    { day: 21, category: "Shopping", desc: "Aarong Apparel & Home Goods", baseBdt: 7800, accountId: bankId },
    { day: 23, category: "Transport", desc: "Dhaka Metro & Ride Share", baseBdt: 2450, accountId: walletId },
    { day: 25, category: "Food", desc: "Family Dinner Out", baseBdt: 4900, accountId: bankId },
    { day: 27, category: "Travel", desc: "Weekend Resort / Rail Booking", baseBdt: 6400, accountId: bankId },
  ];

  for (let offset = -11; offset <= 0; offset++) {
    const mKey = shiftMonthKey(anchorMonth, offset);
    const { daysInMonth } = getMonthBounds(mKey);
    const variance = 1 + ((offset + 12) % 4) * 0.04;

    // Income entries
    txRows.push({
      userId,
      accountId: bankId,
      type: "earning",
      amountMinor: Math.round(168000 * 100),
      currency: "BDT",
      category: "Salary",
      description: "Principal Engineering Compensation",
      encryptedDescription: encryptField("Principal Engineering Compensation"),
      date: `${mKey}-01`,
      isRecurring: 1,
    });

    txRows.push({
      userId,
      accountId: usdId,
      type: "earning",
      amountMinor: Math.round((320 + ((offset + 12) % 3) * 85) * 100),
      currency: "USD",
      category: "Freelance",
      description: "Architecture Advisory Retainer",
      encryptedDescription: encryptField("Architecture Advisory Retainer"),
      date: `${mKey}-15`,
    });

    if (offset % 3 === 0) {
      txRows.push({
        userId,
        accountId: bankId,
        type: "earning",
        amountMinor: 1850000,
        currency: "BDT",
        category: "Dividends",
        description: "Quarterly DSE & ETF Dividend Credit",
        encryptedDescription: encryptField("Quarterly DSE & ETF Dividend Credit"),
        date: `${mKey}-24`,
      });
    }

    // Expense entries
    for (const tpl of templateExpenses) {
      const clampedDay = Math.min(tpl.day, daysInMonth);
      // Skip travel in odd months so heatmap intensity varies organically
      if (tpl.category === "Travel" && Math.abs(offset) % 2 === 1) continue;
      const majorAmt =
        tpl.currency === "USD"
          ? tpl.baseBdt
          : Math.round(tpl.baseBdt * variance);
      txRows.push({
        userId,
        accountId: tpl.accountId,
        type: "expense",
        amountMinor: majorAmt * 100,
        currency: tpl.currency ?? "BDT",
        category: tpl.category,
        description: tpl.desc,
        encryptedDescription: encryptField(tpl.desc),
        date: `${mKey}-${String(clampedDay).padStart(2, "0")}`,
        taxSuggested: tpl.taxSuggested ?? 0,
      });
    }
  }

  await db.insert(transactions).values(txRows);

  // 4. Current month budgets
  const [curYear, curMonth] = anchorMonth.split("-").map(Number);
  await db.insert(budgets).values([
    { userId, category: "Housing", limitMinor: 3600000, currency: "BDT", month: curMonth, year: curYear },
    { userId, category: "Food", limitMinor: 2400000, currency: "BDT", month: curMonth, year: curYear },
    { userId, category: "Utilities", limitMinor: 1000000, currency: "BDT", month: curMonth, year: curYear },
    { userId, category: "Transport", limitMinor: 900000, currency: "BDT", month: curMonth, year: curYear },
    { userId, category: "Shopping", limitMinor: 1200000, currency: "BDT", month: curMonth, year: curYear },
    { userId, category: "Health", limitMinor: 750000, currency: "BDT", month: curMonth, year: curYear },
  ]);

  // 5. Savings Goals
  await db.insert(savingsGoals).values([
    {
      userId,
      name: "6-Month Emergency Runway",
      targetMinor: 80000000,
      savedMinor: 54000000,
      currency: "BDT",
      deadline: shiftMonthKey(anchorMonth, 8) + "-01",
    },
    {
      userId,
      name: "Kyoto & Tokyo Autumn Tour",
      targetMinor: 38000000,
      savedMinor: 25500000,
      currency: "BDT",
      deadline: shiftMonthKey(anchorMonth, 10) + "-15",
    },
    {
      userId,
      name: "Solar Home Backup System",
      targetMinor: 25000000,
      savedMinor: 18500000,
      currency: "BDT",
      deadline: shiftMonthKey(anchorMonth, 5) + "-01",
    },
  ]);

  // 6. Net worth history + assets/liabilities
  const nwRows: Array<typeof netWorthSnapshots.$inferInsert> = [
    {
      userId,
      label: "Sanchaypatra Treasury Savings",
      kind: "asset",
      amountMinor: 115000000,
      currency: "BDT",
      note: "5-Year Family Savings Certificate",
      recordedDate: `${anchorMonth}-01`,
    },
    {
      userId,
      label: "DSE Equity & Global ETFs",
      kind: "asset",
      amountMinor: 64000000,
      currency: "BDT",
      note: "Grameenphone + S&P 500 Index",
      recordedDate: `${anchorMonth}-01`,
    },
    {
      userId,
      label: "Auto & Equipment Financing",
      kind: "liability",
      amountMinor: 28000000,
      currency: "BDT",
      note: "Remaining principal balance",
      recordedDate: `${anchorMonth}-01`,
    },
  ];
  for (let offset = -11; offset <= 0; offset++) {
    const mKey = shiftMonthKey(anchorMonth, offset);
    nwRows.push({
      userId,
      label: `Monthly Snapshot ${mKey}`,
      kind: "snapshot",
      amountMinor: (1480000 + (offset + 11) * 84000) * 100,
      currency: "BDT",
      note: "Automated month-end valuation",
      recordedDate: `${mKey}-28`,
    });
  }
  await db.insert(netWorthSnapshots).values(nwRows);

  // 7. Recurring & Subscriptions
  await db.insert(recurringTransactions).values([
    {
      userId,
      name: "Gulshan Apartment Rent",
      kind: "recurring",
      type: "expense",
      amountMinor: 3400000,
      currency: "BDT",
      category: "Housing",
      frequency: "monthly",
      nextDate: `${shiftMonthKey(anchorMonth, 1)}-02`,
    },
    {
      userId,
      name: "Principal Salary Deposit",
      kind: "recurring",
      type: "earning",
      amountMinor: 16800000,
      currency: "BDT",
      category: "Salary",
      frequency: "monthly",
      nextDate: `${shiftMonthKey(anchorMonth, 1)}-01`,
    },
    {
      userId,
      name: "Cloud Compute & AI Pro",
      kind: "subscription",
      type: "expense",
      amountMinor: 2000,
      currency: "USD",
      category: "Education",
      frequency: "monthly",
      nextDate: `${shiftMonthKey(anchorMonth, 1)}-09`,
    },
    {
      userId,
      name: "Spotify Duo & Streaming",
      kind: "subscription",
      type: "expense",
      amountMinor: 89000,
      currency: "BDT",
      category: "Entertainment",
      frequency: "monthly",
      nextDate: `${shiftMonthKey(anchorMonth, 1)}-15`,
    },
  ]);

  // 8. Debts & Investments
  await db.insert(debts).values([
    {
      userId,
      name: "City Bank Auto Loan",
      debtType: "personal_loan",
      balanceMinor: 22000000,
      initialBalanceMinor: 36000000,
      currency: "BDT",
      aprBps: 1150,
      minimumPaymentMinor: 1450000,
      dueDayOfMonth: 10,
    },
    {
      userId,
      name: "Prime Visa Platinum",
      debtType: "credit_card",
      balanceMinor: 6000000,
      initialBalanceMinor: 9000000,
      currency: "BDT",
      aprBps: 2000,
      minimumPaymentMinor: 450000,
      dueDayOfMonth: 22,
    },
  ]);

  await db.insert(investmentHoldings).values([
    {
      userId,
      assetType: "etf",
      ticker: "VOO",
      name: "Vanguard S&P 500 ETF",
      quantityMilli: 7500,
      avgCostMinor: 42000,
      currentPriceMinor: 51500,
      currency: "USD",
      notes: "Core global index position",
    },
    {
      userId,
      assetType: "stock",
      ticker: "GP",
      name: "Grameenphone Ltd (DSE)",
      quantityMilli: 1200000,
      avgCostMinor: 27500,
      currentPriceMinor: 32400,
      currency: "BDT",
      notes: "Dividend telecom holding",
    },
  ]);

  await db.insert(automationRules).values([
    {
      userId,
      name: "Tag Shwapno & Unimart as Food",
      triggerType: "description_contains",
      triggerValue: "Shwapno",
      actionType: "set_category",
      actionValue: "Food",
      priority: 10,
    },
    {
      userId,
      name: "Flag Medical Diagnostics for Tax Review",
      triggerType: "description_contains",
      triggerValue: "Labaid",
      actionType: "flag_tax",
      actionValue: "Health Deduction",
      priority: 8,
    },
  ]);

  await db.insert(notifications).values([
    {
      userId,
      type: "success",
      title: "Monthly Surplus Healthy",
      message: "Your current month savings rate exceeds 40%, keeping your Emergency Runway ahead of schedule.",
    },
    {
      userId,
      type: "info",
      title: "FX Rates Synchronized",
      message: "USD to BDT reference rates refreshed for multi-currency ledger valuation.",
    },
  ]);

  await db.insert(userAchievements).values([
    { userId, badgeKey: "first_tx" },
    { userId, badgeKey: "ten_tx" },
    { userId, badgeKey: "first_budget" },
    { userId, badgeKey: "first_goal" },
    { userId, badgeKey: "nw_100k" },
    { userId, badgeKey: "nw_1m" },
  ]);

  console.log(
    `[seed] Seeded ${txRows.length} transactions across 12 months, 4 accounts, 6 budgets, 3 goals, net worth snapshots, debts, investments, and recurring bills for ${DEMO_EMAIL}`
  );
}

async function seed() {
  for (const accountDef of DEMO_USERS) {
    await seedUserDataset(accountDef);
  }
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exit(1);
  });
