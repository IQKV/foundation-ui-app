import { Group, Title, Breadcrumbs, Anchor, Text } from "@mantine/core";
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
  /** Optional actions rendered at the right of the header row, after the breadcrumbs. */
  toolbar?: React.ReactNode;
  /** Optional element rendered inline after the title. */
  rightSection?: React.ReactNode;
}

/**
 * Compact single-row page header: title (with optional inline content) on the left,
 * breadcrumbs and actions on the right. Wraps gracefully on narrow viewports.
 */
export function PageHeader({ title, breadcrumbs, toolbar, rightSection }: PageHeaderProps) {
  return (
    <Group
      justify="space-between"
      align="center"
      py="xs"
      mb="md"
      wrap="wrap"
      className={classes.titleRow}
    >
      <Group align="center" gap="md">
        <Title order={2} fw={700} size="h3">
          {title}
        </Title>
        {rightSection}
      </Group>

      <Group align="center" gap="sm">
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
                <Text key={i} size="sm" fw={500}>
                  {crumb.label}
                </Text>
              ),
            )}
          </Breadcrumbs>
        )}

        {toolbar}
      </Group>
    </Group>
  );
}
