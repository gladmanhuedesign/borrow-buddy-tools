import { SymbolView } from "expo-symbols";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Chip } from "@/components/paper/Chip";
import { ListState } from "@/components/paper/ListState";
import { PaperBand } from "@/components/paper/PaperBand";
import { Text } from "@/components/ui/Text";
import { listProjects, type ListProjectsOutput } from "@/lib/api.gen";
import { todayKicker } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Project = ListProjectsOutput["projects"][number];

function ProjectCard({ project }: { project: Project }) {
  const colors = useThemeColors();
  const { ready, total } = project;
  return (
    <View className="rounded-card bg-card p-inset" style={depth.card}>
      <View className="flex-row items-start gap-item">
        <Text className="flex-1 font-jk-bold text-[17px] leading-[22px]">{project.name}</Text>
        <Chip label={project.statusLabel} />
      </View>
      <Text className="mt-inline text-[15px] text-muted-foreground">
        {project.dates}
      </Text>

      <View
        className="mt-inset h-[8px] overflow-hidden rounded-full bg-secondary"
        accessibilityRole="progressbar"
        accessibilityLabel={`${ready} of ${total} tools ready`}
      >
        <View className="h-full rounded-full bg-brand" style={{ width: `${total ? (ready / total) * 100 : 0}%` }} />
      </View>
      <Text className="mt-stack font-jk-semibold text-[15px]">
        {ready} of {total} tools ready
      </Text>

      <View className="mt-item">
        {project.tools.map((tool, i) => (
          <View key={tool.id}>
            {i > 0 ? <View className="ml-[34px] h-hairline bg-border" /> : null}
            <View className="min-h-[48px] flex-row items-center gap-item py-stack">
              <SymbolView
                {...symbolProps(tool.ready ? "checkmark.circle.fill" : "circle")}
                size={22}
                tintColor={tool.ready ? colors.brand : colors.mutedForeground}
              />
              <View className="flex-1">
                <Text className="text-[17px] leading-[22px]">
                  {tool.label}
                  {tool.required ? "" : " (optional)"}
                </Text>
                {tool.note ? <Text className="text-[13px] text-muted-foreground">{tool.note}</Text> : null}
              </View>
              <Text className="text-[15px] text-muted-foreground">{tool.statusLabel}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function ProjectsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { data, loading, problem, reload } = useApi("projects", async () => (await listProjects()).projects);
  return (
    <FlatList
      className="flex-1 bg-background"
      data={data ?? []}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={
        <PaperBand
          kicker={todayKicker()}
          title="Projects"
          subtitle="See which tools you have, and which you can borrow."
        />
      }
      ListEmptyComponent={
        <ListState
          loading={loading}
          problem={problem}
          onRetry={reload}
          what="Your projects"
          emptyTitle="No projects yet"
          emptyText="Projects you plan on the website show here with their tool lists."
        />
      }
      renderItem={({ item }) => (
        <View className="px-margin pb-item" style={readable}>
          <ProjectCard project={item} />
        </View>
      )}
    />
  );
}
