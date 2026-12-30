'use client';

import { Pencil } from 'lucide-react';
import { type ReactElement, type ReactNode, useState } from 'react';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';

interface EditDialogProps {
  trigger: ReactElement;
  title: string;
  description: string;
  children: (close: () => void) => ReactNode;
}

/** A form in a dialog. Closing it throws away what wasn't saved. */
export function EditDialog({ trigger, title, description, children }: EditDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="text-sm">{description}</DialogDescription>
        {children(() => {
          setIsOpen(false);
        })}
      </DialogContent>
    </Dialog>
  );
}

/** Opens the dialog of a row. The label says which row. Accepts the props of the trigger. */
export function EditButton({ label, ...props }: { label: string }) {
  return (
    <Button variant="ghost" size="icon-lg" aria-label={label} {...props}>
      <Pencil aria-hidden />
    </Button>
  );
}
