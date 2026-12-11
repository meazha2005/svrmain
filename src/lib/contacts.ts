export interface BranchContact {
  name: string;
  phone: string;
}

export const BRANCH_CONTACTS: readonly BranchContact[] = [
  { name: "Chennai", phone: "9047111234" },
  { name: "Thisayanvilai", phone: "9710812345" },
  { name: "Vilupuram", phone: "9514971234" },
] as const;

export const PRIMARY_SUPPORT_PHONE = "9047111234";
