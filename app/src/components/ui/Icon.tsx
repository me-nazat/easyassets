import type { ComponentType, SVGProps } from "react";
import {
  AdjustmentsHorizontalIcon,
  ArrowDownIcon,
  ArrowDownTrayIcon,
  ArrowLeftIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowRightStartOnRectangleIcon,
  ArrowsRightLeftIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  ArrowUpIcon,
  ArrowUpTrayIcon,
  BanknotesIcon,
  Bars2Icon,
  Bars3Icon,
  BellIcon,
  BoltIcon,
  BookOpenIcon,
  BriefcaseIcon,
  BuildingLibraryIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  CalendarIcon,
  CameraIcon,
  ChartBarSquareIcon,
  ChartPieIcon,
  CheckBadgeIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ClockIcon,
  Cog6ToothIcon,
  ComputerDesktopIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
  DocumentChartBarIcon,
  DocumentDuplicateIcon,
  DocumentTextIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  EyeSlashIcon,
  FilmIcon,
  FingerPrintIcon,
  FireIcon,
  FlagIcon,
  FolderOpenIcon,
  FunnelIcon,
  GlobeAltIcon,
  HeartIcon,
  HomeModernIcon,
  KeyIcon,
  LanguageIcon,
  LinkIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  MicrophoneIcon,
  MoonIcon,
  PaperAirplaneIcon,
  PaperClipIcon,
  PencilSquareIcon,
  PhotoIcon,
  PlayIcon,
  PlusCircleIcon,
  PlusIcon,
  PresentationChartLineIcon,
  QrCodeIcon,
  ReceiptPercentIcon,
  ScaleIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  SparklesIcon,
  Squares2X2Icon,
  StopCircleIcon,
  SunIcon,
  SwatchIcon,
  TableCellsIcon,
  TagIcon,
  TrashIcon,
  TrophyIcon,
  TruckIcon,
  UserCircleIcon,
  UserGroupIcon,
  WalletIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";

export type IconSize = 16 | 20 | 24;

type HeroOutlineComponent = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Single coherent `@heroicons/react/24/outline` registry locked to `strokeWidth={1.5}`
 * across the entire EasyAssets interface (Zero Material Symbols font dependencies).
 */
export const HEROICON_MAP: Record<string, HeroOutlineComponent> = {
  // Navigation & Core Modules
  grid_view: Squares2X2Icon,
  monitoring: PresentationChartLineIcon,
  calendar_month: CalendarDaysIcon,
  receipt_long: ArrowsRightLeftIcon,
  pie_chart: ChartPieIcon,
  chat: SparklesIcon,
  upload_file: ArrowUpTrayIcon,
  bar_chart: ChartBarSquareIcon,
  summarize: DocumentChartBarIcon,
  analytics: DocumentChartBarIcon,
  balance: ScaleIcon,
  trending_up: ArrowTrendingUpIcon,
  trending_down: ArrowTrendingDownIcon,
  local_fire_department: FireIcon,
  account_balance_wallet: WalletIcon,
  account_balance: BuildingLibraryIcon,
  flag: FlagIcon,
  workspace_premium: TrophyIcon,
  work: BriefcaseIcon,
  calculate: CalculatorIcon,
  home: HomeModernIcon,
  group: UserGroupIcon,
  luggage: GlobeAltIcon,
  autorenew: ArrowPathIcon,
  tune: AdjustmentsHorizontalIcon,
  percent: ReceiptPercentIcon,
  folder: FolderOpenIcon,
  emoji_events: TrophyIcon,
  history: ClockIcon,
  notifications: BellIcon,
  verified_user: Cog6ToothIcon,
  verified: CheckBadgeIcon,
  shield: ShieldCheckIcon,

  // Controls, Directional & Form Icons
  add: PlusIcon,
  add_circle: PlusCircleIcon,
  arrow_back: ArrowLeftIcon,
  arrow_downward: ArrowDownIcon,
  arrow_forward: ArrowRightIcon,
  arrow_upward: ArrowUpIcon,
  attach_file: PaperClipIcon,
  auto_awesome: SparklesIcon,
  calendar_today: CalendarIcon,
  event: CalendarIcon,
  check: CheckIcon,
  check_circle: CheckCircleIcon,
  chevron_left: ChevronLeftIcon,
  chevron_right: ChevronRightIcon,
  close: XMarkIcon,
  computer: ComputerDesktopIcon,
  content_copy: DocumentDuplicateIcon,
  contrast: SwatchIcon,
  dark_mode: MoonIcon,
  light_mode: SunIcon,
  delete: TrashIcon,
  download: ArrowDownTrayIcon,
  drag_indicator: Bars2Icon,
  edit: PencilSquareIcon,
  error: ExclamationCircleIcon,
  expand_more: ChevronDownIcon,
  keyboard_arrow_down: ChevronDownIcon,
  keyboard_arrow_up: ChevronUpIcon,
  filter_list: FunnelIcon,
  fingerprint: FingerPrintIcon,
  key: KeyIcon,
  link: LinkIcon,
  lock: LockClosedIcon,
  logout: ArrowRightStartOnRectangleIcon,
  menu: Bars3Icon,
  mic: MicrophoneIcon,
  photo_camera: CameraIcon,
  photo_library: PhotoIcon,
  picture_as_pdf: DocumentTextIcon,
  play_arrow: PlayIcon,
  qr_code_2: QrCodeIcon,
  refresh: ArrowPathIcon,
  search: MagnifyingGlassIcon,
  send: PaperAirplaneIcon,
  stop_circle: StopCircleIcon,
  swap_horiz: ArrowsRightLeftIcon,
  table_chart: TableCellsIcon,
  table_view: TableCellsIcon,
  translate: LanguageIcon,
  visibility: EyeIcon,
  visibility_off: EyeSlashIcon,
  warning: ExclamationTriangleIcon,
  account_circle: UserCircleIcon,
  smartphone: DevicePhoneMobileIcon,

  // Categories
  restaurant: ShoppingBagIcon,
  shopping_cart: ShoppingCartIcon,
  shopping_bag: ShoppingBagIcon,
  directions_car: TruckIcon,
  bolt: BoltIcon,
  movie: FilmIcon,
  favorite: HeartIcon,
  school: BookOpenIcon,
  flight: GlobeAltIcon,
  hotel: HomeModernIcon,
  payments: BanknotesIcon,
  savings: BanknotesIcon,
  credit_card: CreditCardIcon,
  sell: TagIcon,
};

const SIZE_CLASSES: Record<IconSize, string> = {
  16: "h-4 w-4",
  20: "h-5 w-5",
  24: "h-6 w-6",
};

export interface AppIconProps {
  name: string;
  size?: IconSize;
  decorative?: boolean;
  label?: string;
  className?: string;
}

/**
 * Heroicons outline (`24/outline`, 1.5px stroke) icon wrapper with optical sizing:
 * 16px nav, 20px cards/controls, 24px feature highlights.
 */
export function AppIcon({
  name,
  size = 20,
  decorative = true,
  label,
  className,
}: AppIconProps) {
  const IconComp = HEROICON_MAP[name] ?? Squares2X2Icon;
  return (
    <IconComp
      strokeWidth={1.5}
      aria-hidden={decorative && !label ? "true" : undefined}
      aria-label={label}
      className={cn("inline-block shrink-0 align-middle", SIZE_CLASSES[size], className)}
    />
  );
}

/**
 * @deprecated Use `<AppIcon />` or import Heroicons directly (`@heroicons/react/24/outline`).
 * Preserved as a strict Heroicons-backed adapter so zero Material Symbols fonts ever load.
 */
export const MaterialIcon = AppIcon;
export type MaterialIconProps = AppIconProps;
