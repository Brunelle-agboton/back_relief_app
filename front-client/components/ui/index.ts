/**
 * Primitives du design system « Pause Active × Companion ».
 *
 *     import { Button, Screen, Text, TextField } from '@/components/ui';
 *
 * Chaque primitive consomme le thème (`@/theme`) et ne code aucune couleur,
 * taille ni rayon en dur : changer d'ambiance ou passer en sombre ne demande
 * aucune modification ici.
 *
 * Les composants historiques du dossier (`IconSymbol`, `TabBarBackground`,
 * `HapticTab`) restent importés par leur chemin propre et ne font pas partie
 * du design system.
 */
export { Button, MIN_HIT_TARGET } from './Button';
export type { ButtonProps, ButtonSize, ButtonVariant } from './Button';
export { ArticleCard } from './ArticleCard';
export type { ArticleCardProps } from './ArticleCard';
export { Avatar, initialsOf } from './Avatar';
export { BottomSheet } from './BottomSheet';
export type { BottomSheetProps } from './BottomSheet';
export type { AvatarProps } from './Avatar';
export { Card } from './Card';
export type { CardProps, CardVariant } from './Card';
export { Checkbox } from './Checkbox';
export type { CheckboxProps } from './Checkbox';
export { Chip } from './Chip';
export type { ChipProps, ChipVariant } from './Chip';
export { Dialog } from './Dialog';
export type { DialogProps } from './Dialog';
export { Divider } from './Divider';
export { ExStep } from './ExStep';
export type { ExStepProps } from './ExStep';
export { ExTile } from './ExTile';
export type { ExTileProps } from './ExTile';
export { Dots } from './Dots';
export type { DotsProps } from './Dots';
export { FormMessage } from './FormMessage';
export type { FormMessageProps, FormMessageTone } from './FormMessage';
export { GoalBadge } from './GoalBadge';
export type { GoalBadgeProps } from './GoalBadge';
export { Header } from './Header';
export { Heart } from './Heart';
export type { HeartProps } from './Heart';
export { IconButton } from './IconButton';
export type { IconButtonProps, IconButtonVariant } from './IconButton';
export type { HeaderProps } from './Header';
export { LineChart } from './LineChart';
export type { LineChartPoint, LineChartProps } from './LineChart';
export { MediaFrame } from './MediaFrame';
export type { MediaFrameProps } from './MediaFrame';
export { OptionRow } from './OptionRow';
export type { OptionRowProps } from './OptionRow';
export { Radio } from './Radio';
export { Ring } from './Ring';
export type { RingProps } from './Ring';
export type { RadioProps } from './Radio';
export { ProgramTile } from './ProgramTile';
export type { ProgramTileProps } from './ProgramTile';
export { ProgressBar } from './ProgressBar';
export type { ProgressBarProps } from './ProgressBar';
export { Screen, ScrollScreen } from './Screen';
export { SearchField } from './SearchField';
export type { SearchFieldProps } from './SearchField';
export { Stepper } from './Stepper';
export type { StepperProps } from './Stepper';
export type { ScreenProps, ScrollScreenProps } from './Screen';
export { SettingRow } from './SettingRow';
export type { SettingRowProps } from './SettingRow';
export { StatTile } from './StatTile';
export type { StatTileProps } from './StatTile';
export { Streak } from './Streak';
export type { StreakProps } from './Streak';
export { StepHeader } from './StepHeader';
export type { StepHeaderProps } from './StepHeader';
export { StepProgress } from './StepProgress';
export type { StepProgressProps } from './StepProgress';
export { Segmented } from './Segmented';
export type { SegmentedOption, SegmentedProps } from './Segmented';
export { Tag } from './Tag';
export type { TagProps } from './Tag';
export { Text } from './Text';
export type { TextColor, TextProps } from './Text';
export { TextField } from './TextField';
export type { TextFieldProps } from './TextField';
