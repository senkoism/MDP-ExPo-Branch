import { useNavigate } from 'react-router-dom';
import { UI_STRINGS } from '../lib/constants';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';

export interface GuestPromptDialogProps {
  open: boolean;
  onClose: () => void;
}

export function GuestPromptDialog({ open, onClose }: GuestPromptDialogProps) {
  const navigate = useNavigate();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={UI_STRINGS.guestPrompt.title}
      description={UI_STRINGS.guestPrompt.description}
    >
      <Button variant="outline" onClick={onClose}>
        {UI_STRINGS.postDetail.cancel}
      </Button>
      <Button
        variant="accent"
        onClick={() => {
          onClose();
          navigate('/register');
        }}
      >
        {UI_STRINGS.guestPrompt.registerBtn}
      </Button>
      <Button
        onClick={() => {
          onClose();
          navigate('/login');
        }}
      >
        {UI_STRINGS.guestPrompt.loginBtn}
      </Button>
    </Dialog>
  );
}

