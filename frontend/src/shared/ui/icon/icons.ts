/**
 * The icon set, named by meaning.
 *
 * Every glyph the product uses is chosen here and nowhere else. A component
 * imports `SearchIcon`, not `MagnifyingGlassIcon`, so replacing a glyph — or the
 * whole library — is an edit to this file rather than a search across the app.
 * It is also what keeps one set on every surface: there is no second place a
 * different library could be reached from.
 *
 * One concept, one alias. Where two roles genuinely share a meaning they share
 * the alias too, rather than growing a synonym that would let the two drift
 * apart.
 *
 * GitHub and Discord are the exception: those two are official brand marks,
 * wrapped in `brand-icons.tsx`, because Phosphor's redraws are not the logos
 * a reader recognises. Everything else in this file is Phosphor.
 */
export { GithubIcon, DiscordIcon } from './brand-icons'

// Importing each named entry keeps build and dev transforms scoped to these glyphs.
// Navigation and destinations.
export { NewspaperIcon as BlogIcon } from '@phosphor-icons/react/Newspaper'
export { CompassIcon as BrowseIcon } from '@phosphor-icons/react/Compass'
export { BookOpenTextIcon as DocsIcon } from '@phosphor-icons/react/BookOpenText'
export { UploadSimpleIcon as SubmitIcon } from '@phosphor-icons/react/UploadSimple'
export { SquaresFourIcon as DashboardIcon } from '@phosphor-icons/react/SquaresFour'
export { HouseIcon as HomeIcon } from '@phosphor-icons/react/House'
export { ArrowRightIcon as ForwardIcon } from '@phosphor-icons/react/ArrowRight'
export { CaretLeftIcon as PreviousPageIcon } from '@phosphor-icons/react/CaretLeft'
// Also the breadcrumb separator: both point one step further into the trail.
export { CaretRightIcon as NextPageIcon } from '@phosphor-icons/react/CaretRight'
export { QuestionIcon as UnknownPageIcon } from '@phosphor-icons/react/Question'

// Controls.
export { MagnifyingGlassIcon as SearchIcon } from '@phosphor-icons/react/MagnifyingGlass'
export { SortAscendingIcon as SortIcon } from '@phosphor-icons/react/SortAscending'
export { ListIcon as MenuIcon } from '@phosphor-icons/react/List'
export { XIcon as CloseIcon } from '@phosphor-icons/react/X'
export { CopyIcon } from '@phosphor-icons/react/Copy'
export { CheckIcon as ConfirmIcon } from '@phosphor-icons/react/Check'
export { ProhibitIcon as DenyIcon } from '@phosphor-icons/react/Prohibit'
export { TranslateIcon as LanguageIcon } from '@phosphor-icons/react/Translate'
export { SunIcon as LightThemeIcon } from '@phosphor-icons/react/Sun'
export { MoonIcon as DarkThemeIcon } from '@phosphor-icons/react/Moon'
export { ArrowSquareOutIcon as ExternalLinkIcon } from '@phosphor-icons/react/ArrowSquareOut'
export { ShuffleIcon } from '@phosphor-icons/react/Shuffle'

// Account, and the places the project and its maintainer can be reached.
export { SignInIcon } from '@phosphor-icons/react/SignIn'
export { SignOutIcon } from '@phosphor-icons/react/SignOut'
export { XLogoIcon as XIcon } from '@phosphor-icons/react/XLogo'
export { EnvelopeSimpleIcon as EmailIcon } from '@phosphor-icons/react/EnvelopeSimple'

// Facts a catalog row carries.
export { SealCheckIcon as VerifiedIcon } from '@phosphor-icons/react/SealCheck'
export { StarIcon as StarsIcon } from '@phosphor-icons/react/Star'
export { CloudArrowDownIcon as DownloadsIcon } from '@phosphor-icons/react/CloudArrowDown'
export { DownloadSimpleIcon as InstallsIcon } from '@phosphor-icons/react/DownloadSimple'
export { ScalesIcon as LicenseIcon } from '@phosphor-icons/react/Scales'
export { ClockCounterClockwiseIcon as UpdatedIcon } from '@phosphor-icons/react/ClockCounterClockwise'
export { GaugeIcon as ScoreIcon } from '@phosphor-icons/react/Gauge'
export { TrendUpIcon as RisingIcon } from '@phosphor-icons/react/TrendUp'
export { GitCommitIcon as CommitIcon } from '@phosphor-icons/react/GitCommit'

// Installing.
export { TerminalWindowIcon as CliIcon } from '@phosphor-icons/react/TerminalWindow'
export { RobotIcon as AgentIcon } from '@phosphor-icons/react/Robot'
export { ChatTextIcon as AskIcon } from '@phosphor-icons/react/ChatText'
export { SidebarSimpleIcon as AskPanelClosedIcon } from '@phosphor-icons/react/SidebarSimple'
export { SidebarIcon as AskPanelOpenIcon } from '@phosphor-icons/react/Sidebar'
// Outcomes and states.
export { WarningIcon } from '@phosphor-icons/react/Warning'
export { WarningCircleIcon as ErrorIcon } from '@phosphor-icons/react/WarningCircle'
export { ClockIcon as PendingIcon } from '@phosphor-icons/react/Clock'
export { CheckCircleIcon as ApprovedIcon } from '@phosphor-icons/react/CheckCircle'
export { XCircleIcon as RejectedIcon } from '@phosphor-icons/react/XCircle'
export { ShieldCheckIcon as SecureIcon } from '@phosphor-icons/react/ShieldCheck'

// Artifact kinds.
export { PackageIcon as BundleIcon } from '@phosphor-icons/react/Package'
export { StackIcon as ProfileIcon } from '@phosphor-icons/react/Stack'
export { LightningIcon as SkillIcon } from '@phosphor-icons/react/Lightning'
export { SlidersHorizontalIcon as AgentPresetIcon } from '@phosphor-icons/react/SlidersHorizontal'

// Categories. One mark per browse id, none of them the same drawing as a kind.
export { LayoutIcon as UiCategoryIcon } from '@phosphor-icons/react/Layout'
export { ChartBarIcon as UsageCategoryIcon } from '@phosphor-icons/react/ChartBar'
export { PaletteIcon as ThemeCategoryIcon } from '@phosphor-icons/react/Palette'
export { BrainIcon as ModelCategoryIcon } from '@phosphor-icons/react/Brain'
export { IdentificationCardIcon as IdentityCategoryIcon } from '@phosphor-icons/react/IdentificationCard'
export { ChatsCircleIcon as SessionCategoryIcon } from '@phosphor-icons/react/ChatsCircle'
export { HardDrivesIcon as MemoryCategoryIcon } from '@phosphor-icons/react/HardDrives'
export { WrenchIcon as ToolsCategoryIcon } from '@phosphor-icons/react/Wrench'
export { GlobeIcon as BrowserCategoryIcon } from '@phosphor-icons/react/Globe'
export { EyeIcon as VisionCategoryIcon } from '@phosphor-icons/react/Eye'
export { MicrophoneIcon as VoiceCategoryIcon } from '@phosphor-icons/react/Microphone'
export { DatabaseIcon as DocsCategoryIcon } from '@phosphor-icons/react/Database'
export { PuzzlePieceIcon as SkillCategoryIcon } from '@phosphor-icons/react/PuzzlePiece'
export { FlowArrowIcon as WorkflowCategoryIcon } from '@phosphor-icons/react/FlowArrow'
export { GitBranchIcon as GitCategoryIcon } from '@phosphor-icons/react/GitBranch'
export { BellIcon as NotifyCategoryIcon } from '@phosphor-icons/react/Bell'
export { CodeBlockIcon as DevCategoryIcon } from '@phosphor-icons/react/CodeBlock'
export { LockKeyIcon as SecurityCategoryIcon } from '@phosphor-icons/react/LockKey'
export { CloudIcon as RemoteCategoryIcon } from '@phosphor-icons/react/Cloud'
export { StorefrontIcon as MarketCategoryIcon } from '@phosphor-icons/react/Storefront'
export { ConfettiIcon as FunCategoryIcon } from '@phosphor-icons/react/Confetti'
export { DotsThreeCircleIcon as OtherCategoryIcon } from '@phosphor-icons/react/DotsThreeCircle'

export { PauseIcon as PauseArtIcon } from '@phosphor-icons/react/Pause'
export { PlayIcon as PlayArtIcon } from '@phosphor-icons/react/Play'
