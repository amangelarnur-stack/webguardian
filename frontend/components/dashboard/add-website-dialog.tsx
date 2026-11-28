'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Globe, Plus, Loader2 } from 'lucide-react';
import { useCreateWebsite } from '@/lib/hooks/use-websites';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const addWebsiteSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Website name must be at least 2 characters')
    .max(80, 'Website name must be 80 characters or fewer'),
  url: z
    .string()
    .trim()
    .url('Please enter a valid URL including https:// or http://')
    .refine(
      (val) => val.startsWith('http://') || val.startsWith('https://'),
      'URL must start with http:// or https://'
    ),
  checkInterval: z.enum(['60', '300', '600', '1800', '3600']),
});

type AddWebsiteFormValues = z.infer<typeof addWebsiteSchema>;

const INTERVAL_OPTIONS = [
  { value: '60', label: 'Every 1 minute' },
  { value: '300', label: 'Every 5 minutes' },
  { value: '600', label: 'Every 10 minutes' },
  { value: '1800', label: 'Every 30 minutes' },
  { value: '3600', label: 'Every 1 hour' },
];

interface AddWebsiteDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export function AddWebsiteDialog({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
  onSuccess,
}: AddWebsiteDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled
    ? controlledOnOpenChange ?? (() => {})
    : setInternalOpen;

  const createWebsite = useCreateWebsite();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddWebsiteFormValues>({
    resolver: zodResolver(addWebsiteSchema),
    defaultValues: {
      name: '',
      url: 'https://',
      checkInterval: '300',
    },
  });

  const selectedInterval = watch('checkInterval');

  const onSubmit = async (values: AddWebsiteFormValues) => {
    setSubmitError(null);
    try {
      await createWebsite.mutateAsync({
        name: values.name,
        url: values.url,
        check_interval_seconds: Number(values.checkInterval),
      });
      reset();
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Failed to add website. Please try again.'
      );
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSubmitError(null);
    }
    setOpen(nextOpen);
  };

  const pending = isSubmitting || createWebsite.isPending;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger !== undefined ? (
        trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button className="bg-blue-600 text-white hover:bg-blue-700 shadow-xs">
            <Plus className="mr-2 h-4 w-4" />
            Add Website
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Globe className="h-4 w-4" />
            </div>
            Add Website to Monitor
          </DialogTitle>
          <DialogDescription>
            Enter the website URL and monitoring frequency. WebGuardian will
            begin tracking uptime, latency, SSL, and DNS automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="website-name">Display Name</Label>
            <Input
              id="website-name"
              placeholder="e.g., Production Marketing Site"
              {...register('name')}
              disabled={pending}
            />
            {errors.name && (
              <p className="text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="website-url">Website URL</Label>
            <Input
              id="website-url"
              type="url"
              placeholder="https://example.com"
              {...register('url')}
              disabled={pending}
            />
            {errors.url && (
              <p className="text-xs text-rose-600">{errors.url.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="check-interval">Check Interval</Label>
            <Select
              value={selectedInterval}
              onValueChange={(val) =>
                setValue('checkInterval', val as AddWebsiteFormValues['checkInterval'], {
                  shouldValidate: true,
                })
              }
              disabled={pending}
            >
              <SelectTrigger id="check-interval">
                <SelectValue placeholder="Select interval" />
              </SelectTrigger>
              <SelectContent>
                {INTERVAL_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.checkInterval && (
              <p className="text-xs text-rose-600">
                {errors.checkInterval.message}
              </p>
            )}
          </div>

          {submitError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {submitError}
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={pending}
            >
              {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Start Monitoring
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddWebsiteDialog;
