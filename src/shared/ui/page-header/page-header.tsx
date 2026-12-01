import { Group, Title, Breadcrumbs, Anchor, Text, Stack } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import classes from "./page-header.module.css";

export interface BreadcrumbItem {
  label: ReactNode;
  /** If omitted the item renders as plain text (current page). */
  to?: string;
}

interface PageHeaderProps {
  title: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** Optional toolbar row rendered below the title/breadcrumb line. */
  toolbar?: React.ReactNode;
  /** Optional element rendered on the right side of the title. */
  rightSection?: React.ReactNode;
}

export function PageHeader({ title, breadcrumbs, toolbar, rightSection }: PageHeaderProps) {
  return (
    <Stack gap={0} mb="lg">
      {/* Title row */}
      <Group
        justify="space-between"
        align="center"
        py="md"
        className={toolbar ? classes.titleRowWithToolbar : classes.titleRow}
      >
        <Group align="center" gap="md">
          <Title order={2} fw={700} size="h3">
            {title}
          </Title>
          {rightSection}
        </Group>

        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumbs
            separator="/"
            separatorMargin={6}
            classNames={{ separator: classes.breadcrumbSeparator }}
          >
            {breadcrumbs.map((crumb, i) =>
              crumb.to ? (
                <Anchor
                  key={i}
                  component={Link}
                  to={crumb.to}
                  size="sm"
                  c="dimmed"
                  className={classes.crumbLink}
                >
                  {crumb.label}
                </Anchor>
              ) : (
                <Text key={i} size="sm" c="dark" fw={500}>
                  {crumb.label}
                </Text>
              ),
            )}
          </Breadcrumbs>
        )}
      </Group>

      {/* Optional toolbar row */}
      {toolbar && (
        <Group py="sm" className={classes.toolbarRow}>
          {toolbar}
        </Group>
      )}
    </Stack>
  );
}
