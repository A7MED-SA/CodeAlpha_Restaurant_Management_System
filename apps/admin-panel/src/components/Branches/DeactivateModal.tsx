import { Modal } from "../ui/Modal";

interface DeactivateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  branchName: string;
  activeOrders?: number;
  isSubmitting?: boolean;
}

export function DeactivateModal({
  isOpen,
  onClose,
  onConfirm,
  branchName,
  activeOrders,
  isSubmitting,
}: DeactivateModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Deactivate Branch">
      <div className="space-y-4">
        {activeOrders !== undefined && activeOrders > 0 && (
          <div className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <strong>Warning:</strong> This branch has {activeOrders} active order(s).
            Deactivating will prevent new orders but won&apos;t cancel existing ones.
          </div>
        )}

        <p className="text-sm text-secondary-600">
          Are you sure you want to deactivate <strong>{branchName}</strong>?
          Staff won&apos;t be able to use this branch until it&apos;s reactivated.
        </p>

        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-secondary-100">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="btn-danger cursor-pointer"
          >
            {isSubmitting ? "Deactivating..." : "Deactivate"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
