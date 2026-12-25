/** The API's data shapes, as described in its OpenAPI docs. */
export type EventIcon = "MUSIC" | "THEATRE" | "COMEDY" | "SPORTS" | "MOVIE" | "CONFERENCE" | "FESTIVAL" | "OTHER";

export type Event = {
  id: number;
  name: string;
  icon_code: EventIcon;
  venue: string;
  starts_at: string;
};

export type Page<T> = { items: T[]; page: number; size: number; total_count: number };

export type Seat = { id: number; label: string; price_paise: number; status: "AVAILABLE" | "HELD" | "BOOKED" };

export type Booking = {
  id: number;
  event_id: number;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
  total_paise: number;
  /** Seconds left to pay, by the server's clock. */
  expires_in: number;
  seats: { id: number; label: string; price_paise: number }[];
};

/** An answer from the API that is not a success. A status of 0 means it could not be reached. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Problem = { detail?: string; errors?: { field: string; message: string }[] };

/** Turns the API's error into a sentence for people, such as "Seat count must be at least 1." */
export function describeProblem(problem?: Problem): string {
  if (!problem?.errors?.length) return problem?.detail ?? "Something went wrong. Please try again.";
  return problem.errors
    .map(({ field, message }) => {
      const name = field.split(".").at(-1)!.replaceAll("_", " ");
      return `${name[0].toUpperCase()}${name.slice(1)} ${message}.`;
    })
    .join(" ");
}

type Options = {
  method?: "GET" | "POST";
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

/** Sends one request, without any login. Use authApi for pages that need one. */
export async function api<T>(path: string, { method = "GET", body, headers, signal }: Options = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1${path}`, {
      method,
      signal,
      headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  const data = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new ApiError(response.status, describeProblem(data));
  }
  return data as T;
}
