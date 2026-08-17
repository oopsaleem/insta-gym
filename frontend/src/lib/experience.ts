// Gallery routines carry a 3-tier experience rating (RnD explore_routines.json
// workout.experience: 1=beginner, 2=intermediate, 3=advanced).
export function experienceBadge(experience: number | null | undefined): {
  labelKey: 'explore.beginner' | 'explore.intermediate' | 'explore.advanced';
  variant: 'outline' | 'secondary' | 'default';
} | null {
  switch (experience) {
    case 1:
      return { labelKey: 'explore.beginner', variant: 'outline' };
    case 2:
      return { labelKey: 'explore.intermediate', variant: 'secondary' };
    case 3:
      return { labelKey: 'explore.advanced', variant: 'default' };
    default:
      return null;
  }
}
