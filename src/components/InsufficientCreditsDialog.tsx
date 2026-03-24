import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Coins, AlertTriangle, ArrowRight } from 'lucide-react';
import { type CreditEvent } from '@/config/credits';

interface InsufficientCreditsDialogProps {
  open: boolean;
  onClose: () => void;
  required: number;
  balance: number;
  event?: CreditEvent | null;
  eventLabel?: string;
  giftBalance?: number;
  rechargeBalance?: number;
}

export const InsufficientCreditsDialog = ({
  open,
  onClose,
  required,
  balance,
  eventLabel,
  giftBalance = 0,
  rechargeBalance = 0,
}: InsufficientCreditsDialogProps) => {

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? undefined : onClose())}>
      <DialogContent className="max-w-[360px] rounded-3xl p-0 overflow-hidden border-border/50 shadow-2xl gap-0">

        {/* Header */}
        <div className="relative h-24 bg-gradient-to-br from-amber-500/80 via-amber-500 to-amber-600/80 flex items-end justify-center">
          <div className="absolute -bottom-6 flex h-12 w-12 items-center justify-center rounded-xl bg-background shadow-lg border border-border/50">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
          </div>
        </div>

        <div className="px-6 pt-10 pb-2 text-center space-y-1">
          <DialogTitle className="text-lg font-bold text-foreground">Insufficient Credits</DialogTitle>
          {eventLabel && (
            <div className="text-xs text-muted-foreground mt-1">
              Action: <span className="font-medium text-foreground">{eventLabel}</span>
            </div>
          )}
          <div className="text-sm text-muted-foreground mt-2">
            You need <span className="font-bold text-destructive">{required} CR</span> but only have <span className="font-bold text-foreground">{balance} CR</span>.
          </div>
        </div>

        {/* Balance Breakdown */}
        <div className="px-6 py-4 mx-6 my-2 bg-muted/50 rounded-xl border border-border/50 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Gift Credits</span>
            <span className="font-semibold text-foreground">{giftBalance} CR</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Purchased Credits</span>
            <span className="font-semibold text-foreground">{rechargeBalance} CR</span>
          </div>
          <div className="flex items-center justify-between text-sm border-t border-border pt-2">
            <div className="flex items-center gap-1 text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">
              <Coins className="h-3 w-3" /> Total
            </div>
            <span className="text-xl font-black text-foreground">{balance} CR</span>
          </div>
          <div className="text-xs text-destructive font-medium text-center pt-1">
            Shortfall: {Math.max(0, required - balance)} CR
          </div>
        </div>

        <div className="px-6 pb-6 pt-2 flex flex-col gap-3">
          <Button
            className="h-11 w-full gap-2 rounded-xl text-sm font-semibold shadow-lg shadow-amber-500/20 bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => {
              onClose();
              window.location.href = '/settings';
            }}
          >
            Upgrade Plan <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            className="h-11 w-full rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground"
            onClick={onClose}
          >
            Maybe Later
          </Button>
        </div>

      </DialogContent>
    </Dialog>
  );
};
