import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

import { Coins, AlertTriangle, ArrowRight } from 'lucide-react';

interface InsufficientCreditsDialogProps {
  open: boolean;
  onClose: () => void;
  required: number;
  balance: number;
}

export const InsufficientCreditsDialog = ({
  open,
  onClose,
  required,
  balance,
}: InsufficientCreditsDialogProps) => {

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? undefined : onClose())}>
      <DialogContent className="max-w-[360px] rounded-3xl p-0 overflow-hidden border-border/50 shadow-2xl gap-0">
        
        {/* Header Illustration */}
        <div className="relative h-24 bg-gradient-to-br from-amber-500/80 via-amber-500 to-amber-600/80 flex items-end justify-center">
          <div className="absolute -bottom-6 flex h-12 w-12 items-center justify-center rounded-xl bg-background shadow-lg border border-border/50">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
          </div>
        </div>

        <div className="px-6 pt-10 pb-2 text-center space-y-1">
          <DialogTitle className="text-lg font-bold text-foreground">Insufficient Credits</DialogTitle>
          <div className="text-sm text-muted-foreground mt-2">
            You don't have enough credits to perform this action.
          </div>
        </div>

        {/* Balance Display */}
        <div className="px-6 py-4 mx-6 my-2 bg-muted/50 rounded-xl border border-border/50 flex flex-col items-center gap-1">
           <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold uppercase tracking-wider">
              <Coins className="h-3 w-3" /> Current Balance
           </div>
           <div className="text-2xl font-black text-foreground">
              {balance} <span className="text-sm font-medium text-muted-foreground">CR</span>
           </div>
           <div className="text-xs text-destructive font-medium mt-1">
              Required: {required} CR
           </div>
        </div>

        <div className="px-6 pb-6 pt-2 flex flex-col gap-3">
          <Button
            className="h-11 w-full gap-2 rounded-xl text-sm font-semibold shadow-lg shadow-amber-500/20 bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => {
              onClose();
              window.location.href = '/settings';
              // Optionally hash jump to #pricing: navigate('/settings#pricing');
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
