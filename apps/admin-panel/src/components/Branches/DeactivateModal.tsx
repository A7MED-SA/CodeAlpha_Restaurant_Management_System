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
          <div className="p-3 rounded-md bg-yellow-50 text-yellow-800 text-sm">
            <strong>Warning:</strong> This branch has {activeOrders} active order(s).
            Deactivating will prevent new orders but won&apos;t cancel existing ones.
          </div>
        )}

        <p className="text-sm text-secondary-600">
          Are you sure you want to deactivate <strong>{branchName}</strong>?
          Staff won&apos;t be able to use this branch until it&apos;s reactivated.
        </p>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-lg hover:bg-secondary-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? "Deactivating..." : "Deactivate"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
