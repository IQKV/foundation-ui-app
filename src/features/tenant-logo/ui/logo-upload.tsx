import { useRef } from "react";
import { Avatar, Button, Group, Stack, ActionIcon } from "@mantine/core";
import { Upload, Trash2, Building } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useLogoUpload } from "../model/use-logo-upload";
import { TestSelectors } from "@/shared/lib/test-selectors";
import classes from "./logo-upload.module.css";

interface LogoUploadProps {
  tenantKey: string;
  logoUrl: string | null;
}

export function LogoUpload({ tenantKey, logoUrl }: LogoUploadProps) {
  const { t } = useLingui();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    upload,
    delete: deleteLogo,
    isUploading,
    isDeleting,
  } = useLogoUpload(tenantKey);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      upload(file);
    }
  };

  return (
    <Stack align="flex-start" gap="xs" data-testid={TestSelectors.TENANT_LOGO_UPLOAD}>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        className={classes.fileInput}
        onChange={handleFileChange}
        data-testid={TestSelectors.TENANT_LOGO_UPLOAD_FILE_INPUT}
      />
      <Avatar
        src={logoUrl}
        size={88}
        radius="md"
        color="violet"
        className={classes.logo}
        data-testid={TestSelectors.TENANT_LOGO_UPLOAD_IMAGE}
      >
        <Building size={36} />
      </Avatar>
      <Group gap="xs">
        <Button
          variant="outline"
          color="violet"
          size="sm"
          leftSection={<Upload size={14} />}
          loading={isUploading}
          onClick={() => fileInputRef.current?.click()}
          data-testid={TestSelectors.TENANT_LOGO_UPLOAD_UPLOAD_BUTTON}
        >
          <Trans>Upload logo</Trans>
        </Button>
        {logoUrl && (
          <ActionIcon
            color="red"
            variant="light"
            aria-label={t`Remove company logo`}
            loading={isDeleting}
            onClick={deleteLogo}
            data-testid={TestSelectors.TENANT_LOGO_UPLOAD_DELETE_BUTTON}
          >
            <Trash2 size={16} />
          </ActionIcon>
        )}
      </Group>
    </Stack>
  );
}
