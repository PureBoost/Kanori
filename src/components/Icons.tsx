type IconProps = { size?: number; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' | 'false' }

function makeIcon(name: string) {
  return function Icon({ size = 24 }: IconProps) {
    return <span className={`custom-icon icon-${name} icon-size-${size}`} aria-hidden="true" />
  }
}

export const AboutIcon = makeIcon('about')
export const HomeIcon = makeIcon('home')
export const InfoIcon = makeIcon('info')
export const ReferenceIcon = makeIcon('reference')
export const ListeningIcon = makeIcon('listening')
export const PracticeIcon = makeIcon('practice')
export const ProgressIcon = makeIcon('progress')
export const SettingsIcon = makeIcon('settings')
export const StreakIcon = makeIcon('streak')
export const TestIcon = makeIcon('test')
export const VolumeIcon = makeIcon('volume')
