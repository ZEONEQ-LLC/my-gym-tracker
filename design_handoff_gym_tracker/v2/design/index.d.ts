import type * as React from 'react';

export type IconName = 'hantel' | 'pin' | 'plus' | 'minus' | 'check' | 'x' | 'zurueck' | 'weiter' | 'suche' | 'kamera' | 'bearbeiten' | 'loeschen' | 'archiv' | 'kalender' | 'einstellungen' | 'verlauf' | 'profil' | 'passkey' | 'teilen' | 'homescreen' | 'installieren' | 'menue' | 'steigt' | 'sinkt' | 'gehalten' | 'info' | 'achtung' | 'notiz';
export interface Setting { name: string; value: string }
export interface SetEntry { reps: number; weight: number }

export interface IconProps { name: IconName; size?: number; strokeWidth?: number; className?: string; title?: string }
export declare function Icon(props: IconProps): React.ReactElement;
/** Link-Komponente für alles mit `href`. In Next.js: <LinkContext.Provider value={Link}>. */
export declare const LinkContext: React.Context<React.ElementType>;
export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> { children: React.ReactNode; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'md' | 'lg'; icon?: IconName; block?: boolean; busy?: boolean; href?: string }
export declare function Button(props: ButtonProps): React.ReactElement;
export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { icon: IconName; label: string; tone?: 'quiet' | 'fill' | 'accent'; href?: string }
export declare function IconButton(props: IconButtonProps): React.ReactElement;

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> { label: string; hint?: string; error?: string; icon?: IconName; multiline?: boolean }
export declare function TextField(props: TextFieldProps): React.ReactElement;
export interface StepperProps { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; unit?: string }
export declare function Stepper(props: StepperProps): React.ReactElement;
export interface SegmentedControlProps { options: string[]; value: string; onChange: (v: string) => void; label: string }
export declare function SegmentedControl(props: SegmentedControlProps): React.ReactElement;
export interface ChoiceChipsProps { options: string[]; value: string; onChange: (v: string) => void; label: string }
export declare function ChoiceChips(props: ChoiceChipsProps): React.ReactElement;

export interface PinStackProps { weights: number[]; value: number; onChange: (kg: number) => void; label?: string; plateHeight?: number; pinSide?: 'left' | 'right'; lift?: number; room?: number; rods?: boolean; onSet?: (kg: number) => void; className?: string; numbersEvery?: number }
export declare function PinStack(props: PinStackProps): React.ReactElement;
export interface LoadNumberProps { kg: number; max: number; min?: number; size?: 'sm' | 'md' | 'lg' | 'xl'; unit?: boolean; className?: string }
export declare function LoadNumber(props: LoadNumberProps): React.ReactElement;
export declare function stackOf(from: number, to: number, step: number): number[];

export interface SettingRailProps { name: string; positions: string[]; value: string; onChange: (v: string) => void; onEdit?: () => void }
export declare function SettingRail(props: SettingRailProps): React.ReactElement;
export interface SettingsPlateProps { settings: Setting[]; onEdit?: () => void }
export declare function SettingsPlate(props: SettingsPlateProps): React.ReactElement;
export interface MachineFigureProps { seat: number; back: number; load: number; seatMax?: number; backMax?: number; className?: string }
export declare function MachineFigure(props: MachineFigureProps): React.ReactElement;
/** Gerätefotos nach Übung. */
export type Photos = Record<string, string | undefined>;
export interface PhotoSlotProps { src?: string | null; alt?: string; size?: number; onPick?: () => void }
export declare function PhotoSlot(props: PhotoSlotProps): React.ReactElement;

export interface ExerciseCardProps { name: string; when: string; kg?: number; max?: number; photo?: string | null; settings?: Setting[]; state?: 'open' | 'partial' | 'done'; progress?: string; href?: string; logHref?: string; onOpen?: () => void; onLog?: () => void; selected?: boolean }
export declare function ExerciseCard(props: ExerciseCardProps): React.ReactElement;
export interface SetRowProps { index: number; reps: string; weight: string; max: number; active?: boolean; step?: number; onChange: (next: { reps: string; weight: string }) => void; onFocus?: () => void; onRemove?: () => void; onPickWeight?: () => void }
export declare function SetRow(props: SetRowProps): React.ReactElement;
export interface LastSessionProps { when: string; sets: SetEntry[]; max: number }
export declare function LastSession(props: LastSessionProps): React.ReactElement;
export interface SessionEntryProps { day: string; month: string; title: string; sets: SetEntry[]; max: number; note?: string; href?: string; onOpen?: () => void }
export declare function SessionEntry(props: SessionEntryProps): React.ReactElement;

export interface StatRowProps { value: React.ReactNode; label: string; children?: React.ReactNode }
export declare function StatRow(props: StatRowProps): React.ReactElement;
export interface DeltaChipProps { kind: 'up' | 'down' | 'hold' | 'new'; children: React.ReactNode }
export declare function DeltaChip(props: DeltaChipProps): React.ReactElement;
export interface ProgressBarsProps { bars: { label: string; kg: number }[]; plate?: number; height?: number }
export declare function ProgressBars(props: ProgressBarsProps): React.ReactElement;
export interface WeekRhythmProps { weeks: { label: string; count: number }[]; goal?: number; rows?: number }
export declare function WeekRhythm(props: WeekRhythmProps): React.ReactElement;

export interface Tab { id: string; label: string; icon: IconName; href?: string }
export interface TabBarProps { tabs?: Tab[]; value: string; onChange?: (id: string) => void; rail?: boolean }
export declare function TabBar(props: TabBarProps): React.ReactElement;
export interface ScreenTopProps { title?: string; eyebrow?: string; action?: React.ReactNode; children?: React.ReactNode; joined?: boolean }
export declare function ScreenTop(props: ScreenTopProps): React.ReactElement;
export interface ScreenHeaderProps { title?: string; subtitle?: string; onBack?: () => void; backLabel?: string; action?: React.ReactNode; reveal?: boolean }
export declare function ScreenHeader(props: ScreenHeaderProps): React.ReactElement;
export interface ActionBarProps { children: React.ReactNode }
export declare function ActionBar(props: ActionBarProps): React.ReactElement;
export interface SheetProps { open: boolean; title: string; aside?: React.ReactNode; onClose: () => void; children: React.ReactNode; actions?: React.ReactNode }
export declare function Sheet(props: SheetProps): React.ReactElement | null;
export interface NoticeProps { kind?: 'info' | 'success' | 'error'; title: string; children?: React.ReactNode; action?: string; onAction?: () => void }
export declare function Notice(props: NoticeProps): React.ReactElement;
export interface EmptyStateProps { title: string; children: React.ReactNode; action?: string; onAction?: () => void }
export declare function EmptyState(props: EmptyStateProps): React.ReactElement;
export interface AppShellProps { tab: string; onTab?: (id: string) => void; tabs?: Tab[]; children: React.ReactNode; detail?: React.ReactNode }
export declare function AppShell(props: AppShellProps): React.ReactElement;

export interface InstallPromptProps { platform: 'ios' | 'android'; onInstall?: () => void; onClose?: () => void }
export declare function InstallPrompt(props: InstallPromptProps): React.ReactElement;
export interface AppIconProps { size?: number; className?: string }
export declare function AppIcon(props: AppIconProps): React.ReactElement;
export interface WordmarkProps { size?: number; icon?: boolean }
export declare function Wordmark(props: WordmarkProps): React.ReactElement;
export interface PhoneFrameProps { width?: number; height?: number; children: React.ReactNode; className?: string; label?: string }
export declare function PhoneFrame(props: PhoneFrameProps): React.ReactElement;

export interface LandingScopeProps { children: React.ReactNode }
export declare function LandingScope(props: LandingScopeProps): React.ReactElement;
export interface LandingNavProps { signupHref?: string; loginHref?: string }
export declare function LandingNav(props: LandingNavProps): React.ReactElement;
export interface HeroStageProps { signupHref?: string; moreHref?: string }
export declare function HeroStage(props: HeroStageProps): React.ReactElement;
export interface SetupLabProps { id?: string }
export declare function SetupLab(props: SetupLabProps): React.ReactElement;
export declare function LiftScroll(props: { id?: string; photos?: Photos }): React.ReactElement;
export declare function LoadTimeline(): React.ReactElement;
export declare function PaperOrigin(): React.ReactElement;
export declare function HomescreenDrop(): React.ReactElement;
export interface SignUpQuestionsProps { items?: { q: string; a: string }[] }
export declare function SignUpQuestions(props: SignUpQuestionsProps): React.ReactElement;
export interface CtaStageProps { signupHref?: string }
export declare function CtaStage(props: CtaStageProps): React.ReactElement;
export interface LandingFooterProps { loginHref?: string; owner?: string }
export declare function LandingFooter(props: LandingFooterProps): React.ReactElement;
export interface ChalkHandle { burst: (x: number, y: number, power?: number) => void }
export interface ChalkDustProps { className?: string; ref?: React.Ref<ChalkHandle> }
export declare const ChalkDust: React.ForwardRefExoticComponent<ChalkDustProps>;
export interface LandingPageProps { signupHref?: string; loginHref?: string; owner?: string; photos?: Photos }
export declare function LandingPage(props: LandingPageProps): React.ReactElement;
export declare function AppScreens(props: { photos?: Photos }): React.ReactElement;
