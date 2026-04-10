import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Coins, AlertTriangle, ArrowRight } from 'lucide-react';
import { type CreditEvent } from '@/config/credits';
import { useLanguage } from '@/contexts/LanguageContext';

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
  const { t } = useLanguage();
  const ic = (t as any).insufficientCredits || {} as any;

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
          <DialogTitle className="text-lg font-bold text-foreground">{ic.title || "Insufficient Credits"}</DialogTitle>
          {eventLabel && (
            <div className="text-xs text-muted-foreground mt-1">
              {ic.action || "Action:"} <span className="font-medium text-foreground">{eventLabel}</span>
            </div>
          )}
          <div className="text-sm text-muted-foreground mt-2">
            {ic.youNeed || "You need"} <span className="font-bold text-destructive">{required} {ic.cr || "CR"}</span> {ic.butOnlyHave || "but only have"} <span className="font-bold text-foreground">{balance} {ic.cr || "CR"}</span>.
          </div>
        </div>

        {/* Balance Breakdown */}
        <div className="px-6 py-4 mx-6 my-2 bg-muted/50 rounded-xl border border-border/50 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{ic.giftCredits || "Gift Credits"}</span>
            <span className="font-semibold text-foreground">{giftBalance} {ic.cr || "CR"}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{ic.purchasedCredits || "Purchased Credits"}</span>
            <span className="font-semibold text-foreground">{rechargeBalance} {ic.cr || "CR"}</span>
          </div>
          <div className="flex items-center justify-between text-sm border-t border-border pt-2">
            <div className="flex items-center gap-1 text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">
              <Coins className="h-3 w-3" /> {ic.total || "Total"}
            </div>
            <span className="text-xl font-black text-foreground">{balance} {ic.cr || "CR"}</span>
          </div>
          <div className="text-xs text-destructive font-medium text-center pt-1">
            {ic.shortfall || "Shortfall:"} {Math.max(0, required - balance)} {ic.cr || "CR"}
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
            {ic.upgradePlan || "Upgrade Plan"} <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            className="h-11 w-full rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground"
            onClick={onClose}
          >
            {ic.maybeLater || "Maybe Later"}
          </Button>
        </div>

      </DialogContent>
    </Dialog>
  );
};
