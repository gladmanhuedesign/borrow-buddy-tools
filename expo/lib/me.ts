import { getMe } from "./api.gen";
import { useApi } from "./use-api";

/** The signed-in person's name and counts. */
export function useMe() {
  const { data, ...rest } = useApi("me", getMe);
  return { me: data, ...rest };
}
