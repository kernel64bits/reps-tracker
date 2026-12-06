export type Exercise = {
  id: string;
  title: string;
  description: string;
  rep_min: number;
  rep_max: number;
  weight_step: number;
  is_bodyweight: boolean;
  is_assisted: boolean;
  is_per_hand: boolean;
};
