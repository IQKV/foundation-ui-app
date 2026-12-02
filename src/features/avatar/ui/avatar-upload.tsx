import { useRef } from "react";
import { Avatar, Button, Group, Stack, ActionIcon } from "@mantine/core";
import { IconUpload, IconTrash } from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useAvatarUpload } from "../model/use-avatar-upload";
import type { UserProfile } from "@/shared/api";
import { TestSelectors } from "@/shared/lib/test-selectors";
import classes from "./avatar-upload.module.css";

interface AvatarUploadProps {
  profile: UserProfile;
}

export function AvatarUpload({ profile }: AvatarUploadProps) {
  const { t } = useLingui();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    upload,
    delete: deleteAvatar,
    isUploading,
    isDeleting,
  } = useAvatarUpload({
    onSuccess: () => {
      // Handled by query invalidation
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      upload(file);
    }
  };

  const initials = `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();

  return (
    <Stack align="center" gap="xs" data-testid={TestSelectors.AVATAR_UPLOAD}>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        className={classes.fileInput}
        onChange={handleFileChange}
        data-testid={TestSelectors.AVATAR_UPLOAD_FILE_INPUT}
      />
      <Avatar
        src={profile.avatarUrl}
        size={88}
        radius="xl"
        color="blue"
        className={classes.avatar}
        data-testid={TestSelectors.AVATAR_UPLOAD_AVATAR}
      >
        {initials}
      </Avatar>
      <Group gap="xs">
        <Button
          variant="outline"
          color="violet"
          size="sm"
          leftSection={<IconUpload size={14} />}
          loading={isUploading}
          onClick={() => fileInputRef.current?.click()}
          data-testid={TestSelectors.AVATAR_UPLOAD_UPLOAD_BUTTON}
        >
          <Trans>Upload photo</Trans>
        </Button>
        {profile.avatarUrl && (
          <ActionIcon
            color="red"
            variant="light"
            aria-label={t`Remove profile photo`}
            loading={isDeleting}
            onClick={deleteAvatar}
            data-testid={TestSelectors.AVATAR_UPLOAD_DELETE_BUTTON}
          >
            <IconTrash size={16} />
          </ActionIcon>
        )}
      </Group>
    </Stack>
  );
}
