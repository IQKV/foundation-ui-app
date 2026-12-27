import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { createElement } from "react";
import type { ReactNode } from "react";
import type { UseMutationOptions } from "@tanstack/react-query";

export interface FormMutationSuccessNotification<TData, TVariables> {
  title: string;
  /** Static text, or a callback receiving the mutation data and variables. */
  message: string | ((data: TData, variables: TVariables) => string);
  /** Defaults to "green". */
  color?: string;
}

export interface FormMutationErrorNotification {
  title: string;
  /** Static text, or a callback receiving the thrown error. */
  message: string | ((error: Error) => string);
  /** Defaults to "red". */
  color?: string;
  /** Defaults to the lucide X icon. */
  icon?: ReactNode;
}

export interface UseFormMutationOptions<TData, TVariables> {
  mutationFn: UseMutationOptions<TData, Error, TVariables>["mutationFn"];
  /** Query keys to invalidate on success. Each entry is one queryKey tuple. */
  invalidateKeys?: readonly (readonly unknown[])[];
  onSuccess?: (data: TData, variables: TVariables) => void | Promise<void>;
  /** Runs on failure, after errorNotification is shown. For state cleanup. */
  onError?: (error: Error) => void;
  /** Shown on success. Omit when the mutation redirects or needs no feedback. */
  successNotification?: FormMutationSuccessNotification<TData, TVariables>;
  /** Shown on error. Omit to stay silent on failure. */
  errorNotification?: FormMutationErrorNotification;
}

/**
 * Thin wrapper around useMutation that handles the repetitive
 * notifications.show + queryClient.invalidateQueries pattern shared by every
 * feature mutation hook in this codebase.
 */
export function useFormMutation<TData, TVariables>({
  mutationFn,
  invalidateKeys,
  onSuccess,
  onError,
  successNotification,
  errorNotification,
}: UseFormMutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient();

  return useMutation<TData, Error, TVariables>({
    mutationFn,
    onSuccess: async (data, variables) => {
      if (successNotification) {
        notifications.show({
          title: successNotification.title,
          message:
            typeof successNotification.message === "function"
              ? successNotification.message(data, variables)
              : successNotification.message,
          color: successNotification.color ?? "green",
          icon: createElement(Check, { size: 16 }),
        });
      }
      if (invalidateKeys) {
        for (const queryKey of invalidateKeys) {
          void queryClient.invalidateQueries({ queryKey: queryKey as unknown[] });
        }
      }
      await onSuccess?.(data, variables);
    },
    onError: (error) => {
      if (errorNotification) {
        notifications.show({
          title: errorNotification.title,
          message:
            typeof errorNotification.message === "function"
              ? errorNotification.message(error)
              : errorNotification.message,
          color: errorNotification.color ?? "red",
          icon: errorNotification.icon ?? createElement(X, { size: 16 }),
        });
      }
      onError?.(error);
    },
  });
}
