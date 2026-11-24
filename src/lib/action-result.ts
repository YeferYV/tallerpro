export type ActionResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
  data?: Record<string, unknown>;
};

export const actionOk = (message: string, data?: Record<string, unknown>): ActionResult => ({
  ok: true,
  message,
  data,
});

export const actionError = (
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult => ({
  ok: false,
  message,
  fieldErrors,
});
