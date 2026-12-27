import { useState } from "react";
import { useDisclosure } from "@mantine/hooks";

export interface ModalState<T> {
  opened: boolean;
  item: T | null;
  open: (item: T) => void;
  close: () => void;
}

/**
 * Combines useDisclosure + useState for the common pattern of
 * "open a modal with a selected item, clear the item after close animation".
 *
 * The 300 ms deferred clear matches Mantine's default modal exit transition
 * so the item stays in the modal while it fades out.
 */
export function useModalState<T>(clearDelay = 300): ModalState<T> {
  const [opened, { open: openDisclosure, close: closeDisclosure }] = useDisclosure(false);
  const [item, setItem] = useState<T | null>(null);

  const open = (next: T) => {
    setItem(next);
    openDisclosure();
  };

  const close = () => {
    closeDisclosure();
    setTimeout(() => setItem(null), clearDelay);
  };

  return { opened, item, open, close };
}
