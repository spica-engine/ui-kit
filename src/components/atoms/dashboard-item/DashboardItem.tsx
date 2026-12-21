import React, { ReactNode } from "react";
import styles from "./DashboardItem.module.scss";
import Button from "../button/Button";
import Icon from "../icon/Icon";

import { ChartOptions, ChartType } from "chart.js";
import Text from "../text/Text";

import ChartComponent, { TypeChartComponentProps } from "../chart/Chart";

import Section from "components/organisms/section/Section";

export type TypeDashboardItem = {
  headerProps?: {
    content?: ReactNode;
    suffix?: ReactNode;
  };
  /** Click handler of the default settings (cog) button. */
  onSettingsClick?: () => void;
  /** Accessible name of the default settings button. */
  settingsLabel?: string;
  chartProps?: TypeChartComponentProps<ChartType>;
};

const DashboardItem = ({
  headerProps,
  chartProps,
  onSettingsClick,
  settingsLabel = "Settings",
}: TypeDashboardItem) => {
  return (
    <Section className={styles.dashboardItem}>
      <Section.Header>
        <Text>{headerProps?.content}</Text>
        {headerProps?.suffix || (
          <Button
            color="transparent"
            shape="circle"
            className={styles.settingButton}
            onClick={onSettingsClick}
            aria-label={settingsLabel}
            title={settingsLabel}
          >
            <Icon name="cog" className={styles.settingIcon} size="xs" />
          </Button>
        )}
      </Section.Header>
      <Section.Content>
        <ChartComponent
          type={chartProps?.type!}
          data={chartProps?.data!}
          options={chartProps?.options!}
          className={styles.chart}
          aria-label={
            chartProps?.["aria-label"] ??
            (typeof headerProps?.content === "string" ? headerProps.content : undefined)
          }
          plugins={chartProps?.plugins}
        />
      </Section.Content>
    </Section>
  );
};

export default DashboardItem;
