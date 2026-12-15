import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  Container,
  Text,
  Stack,
  Group,
  Box,
  Paper,
  Skeleton,
  Alert,
  Badge,
  Button,
  ActionIcon,
  Popover,
  Tooltip,
  Tabs,
  SimpleGrid,
  Anchor,
  Loader,
  ThemeIcon,
  Divider,
  Collapse,
  Modal,
  ScrollArea,
  Grid,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CircleAlert,
  ExternalLink,
  Eye,
  FileText,
  History,
  Image,
  Link2,
  MapPin,
  Maximize,
  Paperclip,
  SlidersHorizontal,
  Sparkles,
  SquarePen,
  Store,
  Trash2,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { PageTitle } from "@/shared/lib/page-title";
import type { Venue, VenueAsset, VenueAssetPublic, VenueTextContent } from "@/entities/venue";
import { useSession } from "@/processes/session";
import { catalogApi, venueAssetApi, uploadFileToPresignedUrl } from "@/shared/api";
import {
  useVenue,
  VenueDetailHeader,
  EditVenueModal,
  DeleteVenueModal,
  VenueCompletenessCard,
  VenueMetadataSections,
  VenueAiEnrichModal,
  overallCompleteness,
  parseMetadata,
  useVenueEnrichment,
  describeMetadataField,
  formatMetadataChangeValue,
} from "@/features/manage-venue";
import { dayjs } from "@/shared/lib/date-utils";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { useAiContextActions } from "@/features/ask-ai";
import type { ChatEndpoints } from "@/features/ask-ai";
import classes from "./venues_.$venueId.research.module.css";
import accentClasses from "@/features/manage-venue/ui/section-accent.module.css";

export const Route = createFileRoute("/_app/venues_/$venueId/research")({
  // `source` is set when an AI citation links here from the ask-ai drawer.
  // `tab` deep-links straight to a tab (e.g. the venue detail's "Full history" link).
  validateSearch: z.object({
    fromUpload: z.boolean().optional(),
    source: z.string().optional(),
    tab: z.string().optional(),
  }),
  component: VenueResearchPage,
});

// ─── Section card ─────────────────────────────────────────────────────────────

interface InfoSectionCardProps {
  title: React.ReactNode;
  icon: React.ReactNode;
  /** Number of populated fields — shown as completeness badge when total > 0. */
  filled?: number;
  total?: number;
  isLoading?: boolean;
  children: React.ReactNode;
}

function InfoSectionCard({
  title,
  icon,
  filled,
  total,
  isLoading,
  children,
}: InfoSectionCardProps) {
  const allFilled = filled != null && total != null && filled === total && total > 0;
  return (
    <Paper
      withBorder
      radius="md"
      p="lg"
      shadow="sm"
      classNames={{ root: accentClasses.sectionCard }}
    >
      <Group justify="space-between" align="flex-start" mb="sm">
        <Group gap={8}>
          <ThemeIcon size={28} radius="sm" variant="light" color="blue">
            {icon}
          </ThemeIcon>
          <Text size="md" fw={700}>
            {title}
          </Text>
        </Group>
        {filled != null && total != null && total > 0 && (
          <Badge
            variant="light"
            color={allFilled ? "teal" : "gray"}
            size="xs"
            leftSection={
              allFilled ? (
                <Check size={10} style={{ marginTop: 1 }} />
              ) : (
                <TriangleAlert size={10} style={{ marginTop: 1 }} />
              )
            }
          >
            {filled}/{total}
          </Badge>
        )}
      </Group>
      <Divider mb="sm" />
      {isLoading ? (
        <Stack gap={8}>
          {[75, 55, 65, 45].map((w, i) => (
            <Skeleton key={i} height={13} width={`${w}%`} radius="sm" />
          ))}
        </Stack>
      ) : (
        children
      )}
    </Paper>
  );
}

function FieldChip({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  const empty = value == null || value === "";
  return (
    <Group gap={4} wrap="nowrap" style={{ minWidth: 0 }}>
      <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>
        {label}:
      </Text>
      {empty ? (
        <Text size="sm" c="dimmed" fs="italic">
          —
        </Text>
      ) : (
        <Text size="sm" style={{ wordBreak: "break-word" }}>
          {value}
        </Text>
      )}
    </Group>
  );
}

// ─── Preview delete control ───────────────────────────────────────────────────

/**
 * Red delete control for a preview dialog: a subtle trash icon that opens a small
 * confirm popover, mirroring the per-row delete affordance.
 */
function PreviewDeleteButton({
  name,
  isPending,
  onConfirm,
}: {
  name: string;
  isPending: boolean;
  onConfirm: () => void;
}) {
  const { t } = useLingui();
  const [opened, setOpened] = useState(false);
  return (
    <Popover
      opened={opened}
      onClose={() => setOpened(false)}
      position="bottom-end"
      withArrow
      shadow="md"
      width={200}
      withinPortal
    >
      <Popover.Target>
        <ActionIcon
          size="sm"
          variant="subtle"
          color="red"
          aria-label={t`Delete`}
          loading={isPending}
          onClick={() => setOpened(true)}
        >
          <Trash2 size={14} />
        </ActionIcon>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap={8}>
          <Text size="sm" fw={600}>
            <Trans>Delete this item?</Trans>
          </Text>
          <Text size="xs" c="dimmed" lineClamp={2}>
            {name}
          </Text>
          <Group gap={6} justify="flex-end">
            <Button
              size="compact-xs"
              variant="subtle"
              color="gray"
              onClick={() => setOpened(false)}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button
              size="compact-xs"
              color="red"
              loading={isPending}
              onClick={() => {
                setOpened(false);
                onConfirm();
              }}
            >
              <Trans>Delete</Trans>
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

// ─── Photos tab ───────────────────────────────────────────────────────────────

function PhotoGrid({
  photos,
  onPreview,
}: {
  photos: VenueAssetPublic[];
  onPreview: (photo: VenueAssetPublic) => void;
}) {
  const { t } = useLingui();
  return (
    <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing="sm">
      {photos.map((photo, i) => (
        <Box key={photo.id} style={{ position: "relative" }}>
          {photo.sourceUrl ? (
            <img
              src={photo.sourceUrl}
              alt={photo.label ?? photo.fileName ?? ""}
              style={{
                width: "100%",
                height: 130,
                objectFit: "cover",
                display: "block",
                borderRadius: "var(--mantine-radius-sm)",
              }}
            />
          ) : (
            <Group
              justify="center"
              align="center"
              style={{
                height: 130,
                background: "var(--mantine-color-gray-1)",
                borderRadius: "var(--mantine-radius-sm)",
              }}
            >
              <Image size={24} color="var(--mantine-color-gray-4)" />
            </Group>
          )}
          <Group gap={4} wrap="nowrap" style={{ position: "absolute", top: 6, right: 6 }}>
            {photo.sourceUrl && (
              <ActionIcon
                size="sm"
                variant="filled"
                color="dark"
                radius="sm"
                aria-label={t`Open larger preview`}
                onClick={() => onPreview(photo)}
                style={{ opacity: 0.85 }}
              >
                <Maximize size={14} />
              </ActionIcon>
            )}
            <Badge variant="filled" color="dark" size="xs" radius="sm" style={{ opacity: 0.75 }}>
              #{i + 1}
            </Badge>
          </Group>
          {photo.label && (
            <Text size="xs" c="dimmed" lineClamp={1} mt={4}>
              {photo.label}
            </Text>
          )}
        </Box>
      ))}
    </SimpleGrid>
  );
}

const PHOTO_GRID_SKELETON = Array.from({ length: 5 }).map((_, i) => (
  <Skeleton key={i} height={130} radius="sm" />
));

function PhotosTab({
  venueId,
  photos,
  masterPhotos,
  isLoading,
  masterLoading,
  canDelete,
}: {
  venueId: string;
  photos: VenueAssetPublic[];
  masterPhotos: VenueAssetPublic[];
  isLoading: boolean;
  masterLoading: boolean;
  canDelete: boolean;
}) {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState<VenueAssetPublic | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (assetId: string) => venueAssetApi.deleteAsset(venueId, assetId),
    onSuccess: () => {
      setPreview(null);
      void queryClient.invalidateQueries({ queryKey: ["tenant", "venue", venueId] });
      void queryClient.invalidateQueries({ queryKey: ["billing", "usage", "me"] });
      notifications.show({
        message: t`Asset deleted.`,
        color: "green",
        icon: <Check size={16} />,
      });
    },
    onError: (err) => {
      notifications.show({
        message: err instanceof Error ? err.message : t`Could not delete the asset.`,
        color: "red",
        icon: <TriangleAlert size={16} />,
      });
    },
  });

  if (isLoading) {
    return (
      <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing="sm">
        {PHOTO_GRID_SKELETON}
      </SimpleGrid>
    );
  }
  if (photos.length === 0 && masterPhotos.length === 0 && !masterLoading) {
    return (
      <Paper
        withBorder
        p="xl"
        radius="md"
        style={{ textAlign: "center", background: "var(--mantine-color-gray-0)" }}
      >
        <Stack align="center" gap="sm">
          <Image size={40} color="var(--mantine-color-gray-4)" />
          <Text size="sm" c="dimmed">
            <Trans>No photos for this venue.</Trans>
          </Text>
        </Stack>
      </Paper>
    );
  }
  return (
    <Stack gap="md">
      {photos.length > 0 && <PhotoGrid photos={photos} onPreview={setPreview} />}
      {(masterLoading || masterPhotos.length > 0) && (
        <Stack gap="sm">
          {/* Reference photos adopted from the linked master-catalog venue. */}
          <Divider size="md" color="gray.5" my="xs" />
          {masterLoading ? (
            <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing="sm">
              {PHOTO_GRID_SKELETON}
            </SimpleGrid>
          ) : (
            <PhotoGrid photos={masterPhotos} onPreview={setPreview} />
          )}
        </Stack>
      )}

      <Modal
        opened={preview !== null}
        onClose={() => setPreview(null)}
        size="xl"
        centered
        classNames={{
          content: classes.previewModalContent,
          header: classes.previewModalHeader,
          title: classes.previewModalTitle,
          body: classes.previewModalBody,
        }}
        title={
          preview && (
            <Group justify="space-between" wrap="nowrap" w="100%" gap="sm">
              <Text fw={700} size="sm" lineClamp={1}>
                {preview.label ?? preview.fileName ?? t`Photo`}
              </Text>
              {/* Master-catalog reference photos are not this venue's to delete. */}
              {canDelete && photos.some((p) => p.id === preview.id) && (
                <PreviewDeleteButton
                  name={preview.label ?? preview.fileName ?? ""}
                  isPending={deleteMutation.isPending}
                  onConfirm={() => deleteMutation.mutate(preview.id)}
                />
              )}
            </Group>
          )
        }
      >
        {preview?.sourceUrl && (
          <Box p="md" style={{ background: PREVIEW_TOKENS.canvas }}>
            <Box className={classes.previewSurface}>
              <img
                src={preview.sourceUrl}
                alt={preview.label ?? preview.fileName ?? ""}
                style={{ maxWidth: "100%", maxHeight: "72vh", display: "block" }}
              />
            </Box>
          </Box>
        )}
      </Modal>
    </Stack>
  );
}

// ─── Assets tab ───────────────────────────────────────────────────────────────

/** Content types the preview modal can render inline. */
function isPreviewable(contentType: string | null): boolean {
  return (
    Boolean(contentType) && (contentType!.startsWith("image/") || contentType === "application/pdf")
  );
}

/**
 * Design tokens for the asset preview dialog: a hairline-framed card with a
 * 7px radius, a soft shadow, an accent-tinted icon tile and a quiet canvas
 * behind the rendered object.
 */
const PREVIEW_TOKENS = {
  border: "var(--mantine-color-gray-3)",
  borderSubtle: "var(--mantine-color-gray-2)",
  accentText: "var(--mantine-color-blue-8)",
  /** accent at 12% over transparent — the tile behind the loading icon */
  accentTile: "color-mix(in oklab, var(--mantine-color-blue-6) 12%, transparent)",
  /** neutral canvas behind the object, quieter than the dialog chrome */
  canvas: "color-mix(in oklab, var(--mantine-color-gray-1) 55%, var(--app-surface-bg))",
  radius: 7,
  radiusL: 10,
} as const;

function AssetsTab({
  venueId,
  assets,
  isLoading,
  extractingAssetId,
  canDelete,
}: {
  venueId: string;
  assets: VenueAsset[];
  isLoading: boolean;
  /** Asset whose text is still being extracted by the worker, if any. */
  extractingAssetId?: string | null;
  /** Whether the caller may delete assets — tenant owners and admins only. */
  canDelete: boolean;
}) {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState<{
    id: string;
    name: string;
    url: string | null;
    contentType: string | null;
    sizeBytes: number | null;
  } | null>(null);
  // Track which asset's delete popover is open
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (assetId: string) => venueAssetApi.deleteAsset(venueId, assetId),
    onSuccess: () => {
      setDeletingId(null);
      void queryClient.invalidateQueries({ queryKey: ["tenant", "venue", venueId] });
      void queryClient.invalidateQueries({ queryKey: ["billing", "usage", "me"] });
      notifications.show({
        message: t`Asset deleted.`,
        color: "green",
        icon: <Check size={16} />,
      });
    },
    onError: (err) => {
      notifications.show({
        message: err instanceof Error ? err.message : t`Could not delete the asset.`,
        color: "red",
        icon: <TriangleAlert size={16} />,
      });
    },
  });

  const openPreview = async (asset: VenueAsset, name: string) => {
    setPreview({
      id: asset.id,
      name,
      url: null,
      contentType: asset.contentType,
      sizeBytes: asset.sizeBytes,
    });
    try {
      const result = await venueAssetApi.previewUrl(venueId, asset.id);
      setPreview((current) =>
        current ? { ...current, url: result.url, contentType: result.contentType } : current,
      );
    } catch {
      setPreview(null);
      notifications.show({
        message: t`Could not load the preview.`,
        color: "red",
        icon: <TriangleAlert size={16} />,
      });
    }
  };

  return (
    <>
      {isLoading ? (
        <Skeleton height={200} radius="md" />
      ) : assets.length === 0 ? (
        <Paper
          withBorder
          p="xl"
          radius="md"
          style={{ textAlign: "center", background: "var(--mantine-color-gray-0)" }}
        >
          <Stack align="center" gap="sm">
            <Paperclip size={40} color="var(--mantine-color-gray-4)" />
            <Text size="sm" c="dimmed">{t`No assets for this venue.`}</Text>
          </Stack>
        </Paper>
      ) : (
        <Stack gap={6}>
          {assets.map((asset) => {
            const name = asset.label ?? asset.fileName ?? asset.id;
            return (
              <Paper
                key={asset.id}
                withBorder
                p="sm"
                radius="md"
                classNames={{ root: accentClasses.assetRow }}
              >
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                    <ThemeIcon
                      size={32}
                      radius="sm"
                      variant="light"
                      color="gray"
                      style={{ flexShrink: 0 }}
                    >
                      <Paperclip size={16} />
                    </ThemeIcon>
                    <Stack gap={0} style={{ minWidth: 0 }}>
                      <Text size="sm" fw={500} lineClamp={1}>
                        {name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {asset.assetType}
                        {asset.contentType ? ` · ${asset.contentType}` : ""}
                        {asset.sizeBytes != null
                          ? ` · ${Math.round(asset.sizeBytes / 1024)} KB`
                          : ""}
                      </Text>
                    </Stack>
                    {asset.id === extractingAssetId && (
                      <Badge
                        variant="light"
                        color="blue"
                        size="xs"
                        radius="sm"
                        style={{ flexShrink: 0 }}
                      >
                        <Trans>Extracting…</Trans>
                      </Badge>
                    )}
                  </Group>
                  <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
                    {isPreviewable(asset.contentType) && (
                      <Button
                        size="compact-sm"
                        variant="subtle"
                        leftSection={<Eye size={14} />}
                        onClick={() => void openPreview(asset, name)}
                      >
                        <Trans>Preview</Trans>
                      </Button>
                    )}
                    {canDelete && (
                      <Popover
                        opened={deletingId === asset.id}
                        onClose={() => setDeletingId(null)}
                        position="left"
                        withArrow
                        shadow="md"
                        width={200}
                      >
                        <Popover.Target>
                          <Tooltip label={t`Delete asset`} withArrow>
                            <ActionIcon
                              size="sm"
                              variant="subtle"
                              color="red"
                              aria-label={t`Delete asset`}
                              loading={deleteMutation.isPending && deletingId === asset.id}
                              onClick={() => setDeletingId(asset.id)}
                            >
                              <Trash2 size={14} />
                            </ActionIcon>
                          </Tooltip>
                        </Popover.Target>
                        <Popover.Dropdown>
                          <Stack gap={8}>
                            <Text size="sm" fw={600}>
                              <Trans>Delete asset?</Trans>
                            </Text>
                            <Text size="xs" c="dimmed" lineClamp={2}>
                              {name}
                            </Text>
                            <Group gap={6} justify="flex-end">
                              <Button
                                size="compact-xs"
                                variant="subtle"
                                color="gray"
                                onClick={() => setDeletingId(null)}
                              >
                                <Trans>Cancel</Trans>
                              </Button>
                              <Button
                                size="compact-xs"
                                color="red"
                                loading={deleteMutation.isPending}
                                onClick={() => deleteMutation.mutate(asset.id)}
                              >
                                <Trans>Delete</Trans>
                              </Button>
                            </Group>
                          </Stack>
                        </Popover.Dropdown>
                      </Popover>
                    )}
                  </Group>
                </Group>
              </Paper>
            );
          })}
        </Stack>
      )}

      <Modal
        opened={preview !== null}
        onClose={() => setPreview(null)}
        size="xl"
        centered
        classNames={{
          content: classes.previewModalContent,
          header: classes.previewModalHeader,
          title: classes.previewModalTitle,
          body: classes.previewModalBody,
        }}
        title={
          preview && (
            <Group justify="space-between" wrap="nowrap" w="100%" gap="sm">
              <Stack gap={0} style={{ minWidth: 0 }}>
                <Text fw={700} size="sm" lineClamp={1}>
                  {preview.name}
                </Text>
                <Text size="xs" c="dimmed" lineClamp={1}>
                  {preview.contentType ?? t`File`}
                </Text>
              </Stack>
              {canDelete && (
                <PreviewDeleteButton
                  name={preview.name}
                  isPending={deleteMutation.isPending}
                  onConfirm={() => deleteMutation.mutate(preview.id)}
                />
              )}
            </Group>
          )
        }
      >
        {preview && (
          <Box>
            {/* Meta strip: the content-type chip and size, plus a way to the raw file. */}
            <Group
              gap="sm"
              px="md"
              py={8}
              wrap="nowrap"
              justify="space-between"
              style={{ borderBottom: `1px solid ${PREVIEW_TOKENS.borderSubtle}` }}
            >
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                <Badge variant="light" color="blue" radius="sm" size="sm">
                  {preview.contentType?.split("/").pop()?.toUpperCase() ?? t`File`}
                </Badge>
                {preview.sizeBytes != null && (
                  <Text size="xs" c="dimmed">
                    {Math.round(preview.sizeBytes / 1024)} KB
                  </Text>
                )}
              </Group>
              {preview.url && (
                <Anchor
                  href={preview.url}
                  target="_blank"
                  rel="noreferrer"
                  size="xs"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  <ExternalLink size={13} />
                  <Trans>Open</Trans>
                </Anchor>
              )}
            </Group>

            {/* The sunken canvas that holds the rendered object. */}
            <Box p="md" style={{ background: PREVIEW_TOKENS.canvas }}>
              <Box className={classes.previewSurface}>
                {!preview.url ? (
                  <Stack align="center" gap="sm" py="xl">
                    <Box
                      className={classes.previewIconTile}
                      style={{
                        background: PREVIEW_TOKENS.accentTile,
                        color: PREVIEW_TOKENS.accentText,
                      }}
                    >
                      <Image size={26} />
                    </Box>
                    <Loader size="sm" />
                    <Text size="xs" c="dimmed">
                      <Trans>Preparing the preview…</Trans>
                    </Text>
                  </Stack>
                ) : preview.contentType === "application/pdf" ? (
                  <iframe
                    src={preview.url}
                    title={preview.name}
                    style={{ width: "100%", height: "72vh", border: 0, display: "block" }}
                  />
                ) : (
                  <img
                    src={preview.url}
                    alt={preview.name}
                    style={{
                      maxWidth: "100%",
                      maxHeight: "72vh",
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
                )}
              </Box>
            </Box>
          </Box>
        )}
      </Modal>
    </>
  );
}

// ─── Sources tab ─────────────────────────────────────────────────────────────

/** Collapse whitespace so a text chunk renders as a single readable line. */
function sourceLabel(content: string): string {
  return content.trim().replace(/\s+/g, " ");
}

function SourcesTab({
  venueId,
  sources,
  isLoading,
  extractingFileName,
  preview,
  onPreview,
  canDelete,
}: {
  venueId: string;
  sources: VenueTextContent[];
  isLoading: boolean;
  /** File name whose text is still being extracted by the worker, if any. */
  extractingFileName?: string | null;
  /** Source whose preview modal is open — owned by the page so a citation can open it. */
  preview: VenueTextContent | null;
  onPreview: (source: VenueTextContent | null) => void;
  canDelete: boolean;
}) {
  const { t } = useLingui();
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: (sourceId: string) => catalogApi.deleteVenueTextContent(sourceId),
    onSuccess: () => {
      onPreview(null);
      void queryClient.invalidateQueries({ queryKey: ["tenant", "venue", venueId] });
      void queryClient.invalidateQueries({ queryKey: ["billing", "usage", "me"] });
      notifications.show({
        message: t`Source deleted.`,
        color: "green",
        icon: <Check size={16} />,
      });
    },
    onError: (err) => {
      notifications.show({
        message: err instanceof Error ? err.message : t`Could not delete the source.`,
        color: "red",
        icon: <TriangleAlert size={16} />,
      });
    },
  });

  return (
    <>
      {isLoading ? (
        <Skeleton height={200} radius="md" />
      ) : sources.length === 0 && !extractingFileName ? (
        <Paper
          withBorder
          p="xl"
          radius="md"
          style={{ textAlign: "center", background: "var(--mantine-color-gray-0)" }}
        >
          <Stack align="center" gap="sm">
            <FileText size={40} color="var(--mantine-color-gray-4)" />
            <Text size="sm" c="dimmed">{t`No sources for this venue.`}</Text>
          </Stack>
        </Paper>
      ) : (
        <Stack gap={6}>
          {extractingFileName && (
            <Paper withBorder p="sm" radius="md" classNames={{ root: accentClasses.assetRow }}>
              <Group gap="sm" wrap="nowrap">
                <Loader size={18} />
                <Stack gap={0} style={{ minWidth: 0 }}>
                  <Text size="sm" fw={500} lineClamp={1}>
                    <Trans>Extracting text…</Trans>
                  </Text>
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {extractingFileName}
                  </Text>
                </Stack>
              </Group>
            </Paper>
          )}
          {sources.map((source) => (
            <Paper
              key={source.id}
              withBorder
              p="sm"
              radius="md"
              classNames={{ root: accentClasses.assetRow }}
            >
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                  <ThemeIcon
                    size={32}
                    radius="sm"
                    variant="light"
                    color="gray"
                    style={{ flexShrink: 0 }}
                  >
                    <FileText size={16} />
                  </ThemeIcon>
                  <Stack gap={0} style={{ minWidth: 0 }}>
                    <Text size="sm" fw={500} lineClamp={1}>
                      {source.label ?? sourceLabel(source.content)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {source.content.length} <Trans>characters</Trans>
                      {` · ${dayjs(source.createdAt).format("MMM D, YYYY HH:mm")}`}
                    </Text>
                  </Stack>
                </Group>
                <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
                  <Button
                    size="compact-sm"
                    variant="subtle"
                    leftSection={<Eye size={14} />}
                    onClick={() => onPreview(source)}
                  >
                    <Trans>Preview</Trans>
                  </Button>
                </Group>
              </Group>
            </Paper>
          ))}
        </Stack>
      )}

      <Modal
        opened={preview !== null}
        onClose={() => onPreview(null)}
        size="xl"
        centered
        classNames={{
          content: classes.previewModalContent,
          header: classes.previewModalHeader,
          title: classes.previewModalTitle,
          body: classes.previewModalBody,
        }}
        title={
          preview && (
            <Group justify="space-between" wrap="nowrap" w="100%" gap="sm">
              <Stack gap={0} style={{ minWidth: 0 }}>
                <Text fw={700} size="sm" lineClamp={1}>
                  {preview.label ?? sourceLabel(preview.content)}
                </Text>
                <Text size="xs" c="dimmed" lineClamp={1}>
                  {dayjs(preview.createdAt).format("MMM D, YYYY HH:mm")}
                </Text>
              </Stack>
              {canDelete && (
                <PreviewDeleteButton
                  name={preview.label ?? sourceLabel(preview.content)}
                  isPending={deleteMutation.isPending}
                  onConfirm={() => deleteMutation.mutate(preview.id)}
                />
              )}
            </Group>
          )
        }
      >
        {preview && (
          <Box>
            {/* Meta strip: the content kind and its size, mirroring the asset dialog. */}
            <Group
              gap="sm"
              px="md"
              py={8}
              wrap="nowrap"
              justify="space-between"
              style={{ borderBottom: `1px solid ${PREVIEW_TOKENS.borderSubtle}` }}
            >
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                <Badge variant="light" color="blue" radius="sm" size="sm">
                  <Trans>Text</Trans>
                </Badge>
                <Text size="xs" c="dimmed">
                  {preview.content.length} <Trans>characters</Trans>
                </Text>
              </Group>
            </Group>

            {/* The sunken canvas that holds the rendered chunk. */}
            <Box p="md" style={{ background: PREVIEW_TOKENS.canvas }}>
              <Box className={classes.previewTextSurface}>
                <ScrollArea.Autosize mah="72vh" style={{ width: "100%" }}>
                  <Text size="sm" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                    {preview.content}
                  </Text>
                </ScrollArea.Autosize>
              </Box>
            </Box>
          </Box>
        )}
      </Modal>
    </>
  );
}

// ─── History tab ──────────────────────────────────────────────────────────────

/** Rows per page in the detailed metadata change history. */
const HISTORY_PAGE_SIZE = 20;

/** Colour for a change's origin badge: manual / enrichment / import. */
function changeSourceColor(source: string): string {
  switch (source) {
    case "IMPORT":
      return "indigo";
    case "ENRICHMENT":
      return "violet";
    default:
      return "gray"; // MANUAL
  }
}

/**
 * Detailed, pageable metadata change history for the venue — one row per recorded
 * field edit, newest first. The endpoint is a plain offset list (no total count),
 * so paging is previous/next with a disabled Next on the last short page.
 */
function HistoryTab({ venueId }: { venueId: string }) {
  const { t } = useLingui();
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["tenant", "venue", venueId, "metadata-changes", "history", page],
    queryFn: () =>
      catalogApi.getVenueMetadataChanges(venueId, {
        limit: HISTORY_PAGE_SIZE,
        offset: page * HISTORY_PAGE_SIZE,
      }),
  });

  const changes = data?.items ?? [];
  const hasPrevious = page > 0;
  const hasNext = changes.length === HISTORY_PAGE_SIZE;

  if (isLoading) {
    return (
      <Stack gap={6}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={54} radius="md" />
        ))}
      </Stack>
    );
  }

  if (changes.length === 0) {
    return (
      <Paper
        withBorder
        p="xl"
        radius="md"
        style={{ textAlign: "center", background: "var(--mantine-color-gray-0)" }}
      >
        <Stack align="center" gap="sm">
          <History size={40} color="var(--mantine-color-gray-4)" />
          <Text size="sm" c="dimmed">
            {page === 0 ? t`No metadata changes recorded yet.` : t`No more changes.`}
          </Text>
        </Stack>
      </Paper>
    );
  }

  return (
    <Stack gap="md">
      <Stack gap={6}>
        {changes.map((change) => {
          const field = describeMetadataField(change.fieldGroup, change.fieldName);
          return (
            <Paper
              key={change.id}
              withBorder
              p="sm"
              radius="md"
              classNames={{ root: accentClasses.assetRow }}
            >
              <Group justify="space-between" wrap="nowrap" gap="sm">
                <Stack gap={2} style={{ minWidth: 0 }}>
                  <Text size="sm" fw={500} lineClamp={1}>
                    <Text span c="dimmed">
                      {field.section} ·{" "}
                    </Text>
                    {field.field}
                  </Text>
                  <Text size="xs" c="dimmed" style={{ wordBreak: "break-word" }}>
                    {formatMetadataChangeValue(change.oldValue)} →{" "}
                    {formatMetadataChangeValue(change.newValue)}
                  </Text>
                </Stack>
                <Stack gap={4} align="flex-end" style={{ flexShrink: 0 }}>
                  <Badge
                    variant="light"
                    color={changeSourceColor(change.changeSource)}
                    radius="sm"
                    size="xs"
                  >
                    {change.changeSource}
                  </Badge>
                  <Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                    {dayjs(change.createdAt).format("MMM D, YYYY HH:mm")}
                  </Text>
                </Stack>
              </Group>
            </Paper>
          );
        })}
      </Stack>

      <Group justify="space-between">
        <Button
          variant="default"
          size="compact-sm"
          disabled={!hasPrevious}
          onClick={() => setPage((current) => Math.max(0, current - 1))}
        >
          {t`Previous`}
        </Button>
        <Text size="xs" c="dimmed">
          {t`Page ${page + 1}`}
        </Text>
        <Button
          variant="default"
          size="compact-sm"
          disabled={!hasNext}
          onClick={() => setPage((current) => current + 1)}
        >
          {t`Next`}
        </Button>
      </Group>
    </Stack>
  );
}

// ─── Quality control bar — slim banner at the top of the right column ─────────

// ─── Page ─────────────────────────────────────────────────────────────────────

/** How often the Sources list is re-checked while the worker extracts text (ms). */
const EXTRACT_POLL_MS = 5_000;
/** Stop waiting for the extracted source after this long (ms). */
const EXTRACT_TIMEOUT_MS = 2 * 60 * 1_000;

function VenueResearchPage() {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { venueId } = Route.useParams();
  const { fromUpload, source: sourceParam, tab: tabParam } = Route.useSearch();
  const { payload, isPersonalWorkspace } = useSession();
  const authorities = payload?.authorities ?? [];
  // Any tenant member may edit venue fields and metadata; deleting stays with owners and admins.
  const canEdit =
    authorities.includes("MEMBER") ||
    authorities.includes("TENANT_OWNER") ||
    authorities.includes("ADMIN");
  const canDelete = authorities.includes("TENANT_OWNER") || authorities.includes("ADMIN");

  const [editOpened, { open: openEdit, close: closeEdit }] = useDisclosure(false);
  const [deleteOpened, { open: openDelete, close: closeDelete }] = useDisclosure(false);
  const [deletedVenue, setDeletedVenue] = useState<Venue | null>(null);
  const [rawJsonOpened, { toggle: toggleRawJson }] = useDisclosure(false);
  const [aiEnrichOpened, { open: openAiEnrich, close: closeAiEnrich }] = useDisclosure(false);
  // Controlled tab value so a citation deep link can jump to the Sources tab.
  const [activeTab, setActiveTab] = useState<string | null>("details");
  // Preview modal state lives here so both the Sources tab and a citation can open it.
  const [previewSource, setPreviewSource] = useState<VenueTextContent | null>(null);

  const enrichment = useVenueEnrichment(venueId);

  const queryClient = useQueryClient();
  const [uploadingAsset, setUploadingAsset] = useState(false);
  // Set after a document upload; cleared once its extracted source row lands.
  const [extracting, setExtracting] = useState<{ assetId: string; fileName: string } | null>(null);
  const assetFileInputRef = useRef<HTMLInputElement>(null);

  const VENUE_CHAT_ENDPOINTS: ChatEndpoints = useMemo(
    () => ({
      send: "/v1/catalog/chat",
      sessions: "/v1/catalog/chat/sessions",
      messages: "/v1/catalog/chat/sessions/:sessionId/messages",
      delete: "/v1/catalog/chat/sessions/:sessionId",
    }),
    [],
  );

  useAiContextActions(
    useMemo(
      () => [
        { label: t`Summarise this venue`, message: t`Give me a short summary of this venue.` },
        { label: t`What's missing?`, message: t`Which profile fields are empty or incomplete?` },
        {
          label: t`What documents exist?`,
          message: t`What documents and sources are attached to this venue?`,
        },
      ],
      [t],
    ),
    { endpoints: VENUE_CHAT_ENDPOINTS, venueId },
  );

  const { data: venue, isLoading, isError, refetch, isFetching } = useVenue(venueId);

  // Client-side profile completeness, derived from the raw metadata document.
  const completeness = overallCompleteness(parseMetadata(venue?.metadata ?? null));

  // Photos come from the tenant venue asset photos endpoint.
  // Fetched unconditionally for this venue once the venue is loaded.
  const { data: photosData, isLoading: photosLoading } = useQuery({
    queryKey: ["tenant", "venue", venueId, "photos"],
    queryFn: () => catalogApi.listVenueAssetPhotos(venueId),
    enabled: Boolean(venue),
  });

  const photos = photosData?.items ?? [];

  // Reference photos from the linked master-catalog venue, when this venue has one.
  const { data: masterPhotosData, isLoading: masterPhotosLoading } = useQuery({
    queryKey: ["tenant", "venue", venueId, "master-photos"],
    queryFn: () => catalogApi.listVenueMasterPhotos(venueId),
    enabled: Boolean(venue?.masterVenueId),
  });

  const masterPhotos = masterPhotosData?.items ?? [];

  // Tab counter: the venue's own photos plus the master-catalog reference photos.
  const photoCount = photos.length + masterPhotos.length;

  // All assets (photos and attachments) come from the venue assets endpoint.
  const { data: assetsData, isLoading: assetsLoading } = useQuery({
    queryKey: ["tenant", "venue", venueId, "assets"],
    queryFn: () => catalogApi.listVenueAssets(venueId),
    enabled: Boolean(venue),
  });

  const assets = assetsData?.items ?? [];

  // Text-content rows (extracted source chunks) linked to the venue.
  const { data: sourcesData, isLoading: sourcesLoading } = useQuery({
    queryKey: ["tenant", "venue", venueId, "sources"],
    queryFn: () => catalogApi.listVenueTextContents(venueId),
    enabled: Boolean(venue),
  });

  const sources = sourcesData?.items ?? [];

  // Deep link from an AI citation: open the cited source once the list has loaded,
  // then drop the param so closing the preview keeps it closed.
  useEffect(() => {
    if (!sourceParam || sourcesLoading) return;
    const cited = sources.find((s) => s.id === sourceParam);
    if (cited) {
      setPreviewSource(cited);
      setActiveTab("sources");
    }
    void navigate({
      to: "/venues/$venueId/research",
      params: { venueId },
      search: {},
      replace: true,
    });
  }, [sourceParam, sourcesLoading, sources, navigate, venueId]);

  // Deep link from the venue detail "Full history" link: open the requested tab, then
  // drop the param so subsequent manual tab switches are not overridden.
  useEffect(() => {
    if (!tabParam) return;
    setActiveTab(tabParam);
    void navigate({
      to: "/venues/$venueId/research",
      params: { venueId },
      search: {},
      replace: true,
    });
  }, [tabParam, navigate, venueId]);

  const hasPhoto = Boolean(venue?.primaryPhotoUrl);
  /** Drives the master-match icon in the profile card header. */
  const isMasterLinked = Boolean(venue?.masterVenueId);

  const mapUrl =
    venue?.locationLat && venue?.locationLng
      ? `https://maps.google.com/?q=${venue.locationLat},${venue.locationLng}`
      : null;

  const handleDeleteSuccess = () => void navigate({ to: "/venues" });

  // Wait for the processing worker to text-mine an uploaded document, then refresh the tabs.
  // The worker extracts asynchronously, so the Sources row is not there right after confirm.
  // shortcut: polls the full sources list; move to a lightweight status endpoint if a venue
  // accumulates many large sources.
  useEffect(() => {
    if (!extracting) return;
    let cancelled = false;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      void (async () => {
        if (Date.now() - startedAt > EXTRACT_TIMEOUT_MS) {
          window.clearInterval(timer);
          if (cancelled) return;
          setExtracting(null);
          notifications.show({
            message: t`Text extraction is taking longer than expected — refresh the Sources tab shortly.`,
            color: "orange",
            icon: <TriangleAlert size={16} />,
          });
          return;
        }
        try {
          const { items } = await catalogApi.listVenueTextContents(venueId);
          if (cancelled) return;
          if (items.some((s) => s.sourceAssetId === extracting.assetId)) {
            window.clearInterval(timer);
            setExtracting(null);
            await queryClient.invalidateQueries({ queryKey: ["tenant", "venue", venueId] });
            notifications.show({
              message: t`Source text extracted.`,
              color: "green",
              icon: <Check size={16} />,
            });
          }
        } catch {
          // Network blip — the next tick retries.
        }
      })();
    }, EXTRACT_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [extracting, venueId, queryClient, t]);

  /** Initiate → PUT to MinIO → confirm, then refresh the venue's asset queries. */
  const handleUploadAsset = async (file: File) => {
    setUploadingAsset(true);
    try {
      const init = await venueAssetApi.initiateUpload(venueId, {
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
        sizeBytes: file.size,
      });
      await uploadFileToPresignedUrl(init.presignedUploadUrl, file, () => {});
      const isDocument = !file.type.startsWith("image/");
      await venueAssetApi.confirmUpload(venueId, init.assetId, {
        objectKey: init.objectKey,
        fileName: file.name,
        assetType: isDocument ? "DOCUMENT" : "PHOTO",
      });
      await queryClient.invalidateQueries({ queryKey: ["tenant", "venue", venueId] });
      void queryClient.invalidateQueries({ queryKey: ["billing", "usage", "me"] });
      notifications.show({
        message: t`Asset uploaded.`,
        color: "green",
        icon: <Check size={16} />,
      });
      // Photos produce no text; documents are mined in the background.
      if (isDocument) setExtracting({ assetId: init.assetId, fileName: file.name });
    } catch (err) {
      notifications.show({
        message:
          err instanceof Error ? err.message : t`Could not upload the asset. Please try again.`,
        color: "red",
        icon: <TriangleAlert size={16} />,
      });
    } finally {
      setUploadingAsset(false);
      if (assetFileInputRef.current) assetFileInputRef.current.value = "";
    }
  };

  // Completeness counts for section cards
  const locationFilled = [venue?.locationLat, venue?.locationLng].filter(
    (coordinate) => coordinate != null,
  ).length;

  if (isError) {
    return (
      <Container size="xl" py={0}>
        <PageTitle segments={[t`Venues`, t`Venue`]} />
        <Alert
          icon={<CircleAlert size={16} />}
          title={<Trans>Failed to load the venue</Trans>}
          color="red"
          variant="light"
          mt="md"
        >
          <Trans>The venue could not be found or the API is unavailable.</Trans>
          <Group mt="sm">
            <Button
              variant="light"
              color="red"
              size="xs"
              data-testid={TestSelectors.VENUE_DETAIL_ERROR_RETRY_BUTTON}
              onClick={() => void refetch()}
            >
              <Trans>Retry</Trans>
            </Button>
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              onClick={() => void navigate({ to: "/venues" })}
            >
              <Trans>Back to list</Trans>
            </Button>
          </Group>
        </Alert>
      </Container>
    );
  }

  return (
    <motion.div
      initial={fromUpload ? { opacity: 0, y: 24 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <Container size="100%" px="md" py={0} style={{ maxWidth: 1600 }}>
        <PageTitle
          segments={[
            t`Venues`,
            venue ? [venue.name, venue.city].filter(Boolean).join(", ") : t`Venue`,
          ]}
        />
        <VenueDetailHeader
          title={venue ? [venue.name, venue.city].filter(Boolean).join(", ") : <Trans>Venue</Trans>}
          titleExtra={
            isPersonalWorkspace ? (
              <Badge variant="outline" color="indigo" size="sm" radius="sm">
                <Trans>Personal Workspace</Trans>
              </Badge>
            ) : undefined
          }
          activeView="research"
          venueId={venueId}
          isRefreshing={isFetching}
          onRefresh={() =>
            void queryClient.invalidateQueries({ queryKey: ["tenant", "venue", venueId] })
          }
          actions={
            canEdit ? (
              <>
                <Button
                  variant="filled"
                  size="sm"
                  leftSection={<SquarePen size={15} />}
                  disabled={!venue}
                  data-testid={TestSelectors.VENUE_DETAIL_EDIT_BUTTON}
                  onClick={openEdit}
                >
                  <Trans>Edit Manually</Trans>
                </Button>
                {sources.length > 0 && completeness.percent < 100 && (
                  <Button
                    variant="light"
                    color="violet"
                    size="sm"
                    leftSection={<Sparkles size={15} />}
                    disabled={!venue}
                    onClick={openAiEnrich}
                  >
                    <Trans>Fill empty fields</Trans>
                  </Button>
                )}
                <Button
                  variant="light"
                  size="sm"
                  leftSection={<Upload size={15} />}
                  disabled={!venue}
                  loading={uploadingAsset}
                  data-testid={TestSelectors.VENUE_DETAIL_ASSET_UPLOAD_BUTTON}
                  onClick={() => assetFileInputRef.current?.click()}
                >
                  <Trans>Upload asset</Trans>
                </Button>
                <input
                  ref={assetFileInputRef}
                  type="file"
                  hidden
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0];
                    if (file) void handleUploadAsset(file);
                  }}
                />
                {canDelete && (
                  <Button
                    variant="light"
                    color="red"
                    size="sm"
                    leftSection={<Trash2 size={15} />}
                    disabled={!venue}
                    data-testid={TestSelectors.VENUE_DETAIL_DELETE_BUTTON}
                    onClick={() => {
                      setDeletedVenue(venue ?? null);
                      openDelete();
                    }}
                  >
                    <Trans>Delete</Trans>
                  </Button>
                )}
              </>
            ) : undefined
          }
        />

        <Grid gap="lg">
          {/* ── Left column: profile + info cards ──────────────────────── */}
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="md">
              {/* Profile card */}
              <Paper
                withBorder
                radius="md"
                shadow="sm"
                style={{ overflow: "hidden" }}
                data-testid={TestSelectors.VENUE_DETAIL_HERO}
              >
                <Box style={{ position: "relative", height: 160 }}>
                  <Box
                    style={{
                      height: "100%",
                      background: hasPhoto
                        ? `url(${venue!.primaryPhotoUrl}) center/cover no-repeat`
                        : "linear-gradient(135deg, var(--mantine-color-gray-2) 0%, var(--mantine-color-gray-4) 100%)",
                    }}
                  />
                  {isLoading && <Skeleton height={160} radius={0} />}
                  {!isLoading && !hasPhoto && (
                    <Group
                      justify="center"
                      align="center"
                      style={{
                        position: "absolute",
                        inset: 0,
                        opacity: 0.2,
                      }}
                    >
                      <Store size={64} color="var(--mantine-color-gray-7)" />
                    </Group>
                  )}
                  {!isLoading && (
                    <Box
                      style={{
                        position: "absolute",
                        top: "var(--mantine-spacing-sm)",
                        right: "var(--mantine-spacing-sm)",
                      }}
                    >
                      {/* Master linkage is internal system info — subtle backdrop hint, no label. */}
                      <ThemeIcon
                        aria-hidden
                        size={22}
                        radius="xl"
                        variant={isMasterLinked ? "filled" : "light"}
                        color={isMasterLinked ? "blue" : "gray"}
                      >
                        <Link2 size={12} />
                      </ThemeIcon>
                    </Box>
                  )}
                </Box>
              </Paper>

              {/* Quality control — detailed completeness breakdown */}
              <VenueCompletenessCard completeness={completeness} isLoading={isLoading} />

              {/* Map coordinates */}
              <InfoSectionCard
                title={<Trans>Coordinates</Trans>}
                icon={<MapPin size={14} />}
                filled={locationFilled}
                total={2}
                isLoading={isLoading}
              >
                <Stack gap={6}>
                  <FieldChip
                    label={<Trans>Coordinates</Trans>}
                    value={
                      venue?.locationLat != null && venue?.locationLng != null ? (
                        <Group gap={6} wrap="nowrap">
                          <Text size="sm">
                            {String(venue.locationLat)}, {String(venue.locationLng)}
                          </Text>
                          {mapUrl && (
                            <Anchor
                              href={mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              size="sm"
                            >
                              <Group gap={3} wrap="nowrap">
                                <ExternalLink size={11} />
                                <Trans>Maps</Trans>
                              </Group>
                            </Anchor>
                          )}
                        </Group>
                      ) : null
                    }
                  />
                </Stack>
              </InfoSectionCard>

              {/* Record */}
              <InfoSectionCard
                title={<Trans>Identifiers & timestamps</Trans>}
                icon={<SlidersHorizontal size={14} />}
                isLoading={isLoading}
              >
                <Stack gap={6}>
                  <FieldChip
                    label={<Trans>Venue ID</Trans>}
                    value={
                      venue ? (
                        <Text size="sm" ff="monospace">
                          {venue.id}
                        </Text>
                      ) : null
                    }
                  />
                  <FieldChip
                    label={<Trans>Created</Trans>}
                    value={
                      venue?.createdAt ? dayjs(venue.createdAt).format("MMM D, YYYY HH:mm") : null
                    }
                  />
                  <FieldChip
                    label={<Trans>Updated</Trans>}
                    value={
                      venue?.updatedAt ? dayjs(venue.updatedAt).format("MMM D, YYYY HH:mm") : null
                    }
                  />
                </Stack>
              </InfoSectionCard>
            </Stack>
          </Grid.Col>

          {/* ── Right column: tabs ─────────────────────────────────────── */}
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="md">
              {/* ── Tabs — mirrors admin VenueProfileWidget tab structure ─────── */}
              <Tabs value={activeTab} onChange={setActiveTab} keepMounted={false}>
                <Tabs.List classNames={{ list: classes.tabsList }}>
                  <Tabs.Tab
                    value="details"
                    leftSection={<SlidersHorizontal size={15} />}
                    classNames={{ tab: classes.tab }}
                  >
                    <Trans>Details</Trans>
                  </Tabs.Tab>
                  {venue && (
                    <Tabs.Tab
                      value="photos"
                      leftSection={<Image size={15} />}
                      classNames={{ tab: classes.tab }}
                      rightSection={
                        !photosLoading && photoCount > 0 ? (
                          <Badge size="sm" variant="filled" color="blue" circle>
                            {photoCount}
                          </Badge>
                        ) : undefined
                      }
                    >
                      <Trans>Gallery</Trans>
                    </Tabs.Tab>
                  )}
                  {venue && (
                    <Tabs.Tab
                      value="assets"
                      leftSection={<Paperclip size={15} />}
                      classNames={{ tab: classes.tab }}
                      rightSection={
                        !assetsLoading && assets.length > 0 ? (
                          <Badge size="sm" variant="filled" color="blue" circle>
                            {assets.length}
                          </Badge>
                        ) : undefined
                      }
                    >
                      <Trans>Assets</Trans>
                    </Tabs.Tab>
                  )}
                  {venue && (
                    <Tabs.Tab
                      value="sources"
                      leftSection={<FileText size={15} />}
                      classNames={{ tab: classes.tab }}
                      rightSection={
                        !sourcesLoading && sources.length > 0 ? (
                          <Badge size="sm" variant="filled" color="blue" circle>
                            {sources.length}
                          </Badge>
                        ) : undefined
                      }
                    >
                      <Trans>Sources</Trans>
                    </Tabs.Tab>
                  )}
                  {venue && (
                    <Tabs.Tab
                      value="history"
                      leftSection={<History size={15} />}
                      classNames={{ tab: classes.tab }}
                    >
                      <Trans>History</Trans>
                    </Tabs.Tab>
                  )}
                </Tabs.List>

                {/* ── Details tab ──────────────────────────────────────────────── */}
                <Tabs.Panel value="details">
                  <Stack gap="md" pt="sm">
                    {/* ── Metadata (any tenant member) ─────────────────────────── */}
                    {canEdit && venue && (
                      <>
                        <Divider
                          label={
                            <Text
                              size="xs"
                              fw={700}
                              tt="uppercase"
                              c="dimmed"
                              className={classes.sectionLabel}
                            >
                              <Trans>Metadata</Trans>
                            </Text>
                          }
                          labelPosition="left"
                          my="sm"
                        />

                        <Stack gap="md">
                          <VenueMetadataSections
                            venueId={venueId}
                            metadata={venue.metadata ?? null}
                            venue={venue}
                            isLoading={isLoading}
                            sources={sources}
                            suggestions={enrichment.pendingPatches}
                            onAcceptSuggestion={(s) =>
                              enrichment.applyPatches([s], venue.metadata ?? null)
                            }
                            onDismissSuggestion={(s) => enrichment.dismissPatch(s)}
                            enrichment={enrichment}
                            onEdit={openEdit}
                          />

                          {/* Raw JSON fallback — read-only, collapsible */}
                          <Paper
                            withBorder
                            radius="md"
                            p="lg"
                            shadow="sm"
                            classNames={{ root: accentClasses.sectionCard }}
                          >
                            <Group
                              justify="space-between"
                              align="flex-start"
                              wrap="nowrap"
                              gap="md"
                            >
                              <Group gap={8}>
                                <ThemeIcon size={28} radius="sm" variant="light" color="gray">
                                  <Paperclip size={14} />
                                </ThemeIcon>
                                <Stack gap={0}>
                                  <Text size="md" fw={700}>
                                    <Trans>Raw JSON document</Trans>
                                  </Text>
                                  <Text size="xs" c="dimmed">
                                    <Trans>Read-only view of the full metadata string.</Trans>
                                  </Text>
                                </Stack>
                              </Group>
                              <Button
                                variant="subtle"
                                color="gray"
                                size="compact-sm"
                                style={{ flexShrink: 0 }}
                                onClick={toggleRawJson}
                              >
                                {rawJsonOpened ? t`Hide raw JSON` : t`Show raw JSON`}
                              </Button>
                            </Group>
                            <Collapse expanded={rawJsonOpened}>
                              <Divider my="sm" />
                              {isLoading ? (
                                <Skeleton height={120} radius="sm" />
                              ) : (
                                <Box
                                  component="pre"
                                  style={{
                                    margin: 0,
                                    padding: "var(--mantine-spacing-sm)",
                                    background: "var(--mantine-color-gray-0)",
                                    borderRadius: "var(--mantine-radius-sm)",
                                    fontFamily: "var(--mantine-font-family-monospace)",
                                    fontSize: "var(--mantine-font-size-xs)",
                                    whiteSpace: "pre-wrap",
                                    wordBreak: "break-all",
                                    overflowY: "auto",
                                    maxHeight: 400,
                                  }}
                                >
                                  {(() => {
                                    if (!venue.metadata) return t`— no metadata —`;
                                    try {
                                      return JSON.stringify(JSON.parse(venue.metadata), null, 2);
                                    } catch {
                                      return venue.metadata;
                                    }
                                  })()}
                                </Box>
                              )}
                            </Collapse>
                          </Paper>
                        </Stack>
                      </>
                    )}
                  </Stack>
                </Tabs.Panel>

                {/* ── Photos tab ───────────────────────────── */}
                {venue && (
                  <Tabs.Panel value="photos" pt="sm">
                    <PhotosTab
                      venueId={venueId}
                      photos={photos}
                      masterPhotos={masterPhotos}
                      isLoading={photosLoading}
                      masterLoading={masterPhotosLoading}
                      canDelete={canDelete}
                    />
                  </Tabs.Panel>
                )}

                {/* ── Assets tab ───────────────────────────── */}
                {venue && (
                  <Tabs.Panel value="assets" pt="sm">
                    <AssetsTab
                      venueId={venueId}
                      assets={assets}
                      isLoading={assetsLoading}
                      extractingAssetId={extracting?.assetId ?? null}
                      canDelete={canDelete}
                    />
                  </Tabs.Panel>
                )}

                {/* ── Sources tab ──────────────────────────── */}
                {venue && (
                  <Tabs.Panel value="sources" pt="sm">
                    <SourcesTab
                      venueId={venueId}
                      sources={sources}
                      isLoading={sourcesLoading}
                      extractingFileName={extracting?.fileName ?? null}
                      preview={previewSource}
                      onPreview={setPreviewSource}
                      canDelete={canDelete}
                    />
                  </Tabs.Panel>
                )}

                {/* ── History tab ──────────────────────────── */}
                {venue && (
                  <Tabs.Panel value="history" pt="sm">
                    <HistoryTab venueId={venueId} />
                  </Tabs.Panel>
                )}
              </Tabs>
            </Stack>
          </Grid.Col>
        </Grid>

        {canEdit && (
          <>
            <EditVenueModal venue={venue ?? null} opened={editOpened} onClose={closeEdit} />
            {canDelete && (
              <DeleteVenueModal
                venue={deletedVenue}
                opened={deleteOpened}
                onClose={closeDelete}
                onDeleted={handleDeleteSuccess}
              />
            )}
            <VenueAiEnrichModal
              opened={aiEnrichOpened}
              onClose={closeAiEnrich}
              enrichment={enrichment}
              currentMetadata={venue?.metadata ?? null}
              sources={sources}
            />
          </>
        )}
      </Container>
    </motion.div>
  );
}
