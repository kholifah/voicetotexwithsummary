"use client";


import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dataAccess, handleDataAccessError } from "@/lib/data-access";

interface SharePopupProps {
  isOpen: boolean;
  onClose: () => void;
  historyId: string;
}

export default function SharePopup({ isOpen, onClose, historyId }: SharePopupProps) {
  const [loading, setLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCreateShare = async () => {
    if (!historyId) return;

    setLoading(true);
    setError(null);
    setShareUrl(null);

    try {
      // Get current session
      const session = await dataAccess.supabase.auth.getSession();
      if (!session) {
        throw new Error("You must be logged in to create a share link");
      }

      // Create share token via API
      const data = await dataAccess.api.post<{ share_token: string }>('/api/share/create', {
        history_id: historyId
      });
      
      const fullUrl = `${window.location.origin}/share/${data?.share_token}`;
      setShareUrl(fullUrl);
    } catch (err) {
      const errorMsg = handleDataAccessError(err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const handleClose = () => {
    setShareUrl(null);
    setError(null);
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) handleClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Share Transcription</DialogTitle>
        </DialogHeader>
        <div className="mb-4">
          <p className="text-sm text-muted-foreground mb-4">
            Create a shareable link that allows others to view this transcription without logging in.
          </p>

          {!shareUrl && !error && (
            <Button
              onClick={handleCreateShare}
              disabled={loading}
              className="w-full"
            >
              {loading ? 'Creating...' : 'Create Share Link'}
            </Button>
          )}

          {error && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 mb-4">
              <p className="text-destructive text-sm">{error}</p>
            </div>
          )}

          {shareUrl && (
            <div className="space-y-4">
              <div className="bg-success/10 border border-success/20 rounded-md p-3">
                <p className="text-success text-sm font-medium mb-2">Share link created successfully!</p>
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 text-sm"
                  />
                  <Button
                    onClick={handleCopyLink}
                    variant="secondary"
                    className="px-3 py-1 text-sm"
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                <p><strong>Note:</strong> This link will expire in 30 days and can be accessed by anyone with the URL.</p>
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline" type="button" onClick={handleClose}>
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
