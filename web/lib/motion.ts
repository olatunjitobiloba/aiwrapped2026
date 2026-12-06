export const springSnappy = {
  type: "spring" as const,
  stiffness: 400,
  damping: 30,
  mass: 0.8,
};

export const springFluid = {
  type: "spring" as const,
  stiffness: 300,
  damping: 28,
  mass: 1,
};

export const springGentle = {
  type: "spring" as const,
  stiffness: 200,
  damping: 24,
  mass: 1.1,
};
