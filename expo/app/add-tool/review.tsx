import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { FlowHeader } from "@/components/add-tool/FlowHeader";
import { ReviewCard } from "@/components/add-tool/ReviewCard";
import { ListState } from "@/components/paper/ListState";
import { getToolOptions } from "@/lib/api.gen";
import { openDraft, useDraftItems } from "@/lib/drafts";
import { useApi } from "@/lib/use-api";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/tools"));

/** Review, one tool at a time. Opened for a batch, or for one saved draft from My Tools. */
export default function ReviewScreen() {
  const params = useLocalSearchParams<{ batch?: string; draft?: string }>();
  const [batch, setBatch] = useState(params.batch);
  const [missing, setMissing] = useState(false);
  const items = useDraftItems(batch);
  const { data: options } = useApi("tool-options", getToolOptions);

  // A saved draft is opened on its own.
  useEffect(() => {
    if (batch || !params.draft) return;
    let alive = true;
    openDraft(params.draft)
      .then((opened) => {
        if (!alive) return;
        if (opened) setBatch(opened.batchId);
        else setMissing(true);
      })
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
    };
  }, [batch, params.draft]);

  const open = items.filter((item) => item.outcome === "open");
  const current = open[0];

  // A card with no photo that was skipped leaves nothing behind, so there is nothing to show.
  const hadItems = useRef(false);
  if (items.length > 0) hadItems.current = true;
  const emptied = hadItems.current && items.length === 0;
  useEffect(() => {
    if (emptied) leave();
  }, [emptied]);

  // Nothing left to review: the batch is done.
  const finished = !!batch && items.length > 0 && !current;
  useEffect(() => {
    if (finished) router.replace({ pathname: "/add-tool/done", params: { batch } });
  }, [finished, batch]);

  if (!current) {
    return (
      <View className="flex-1 bg-background">
        <FlowHeader title="New tool" onBack={leave} />
        {finished ? null : (
          <ListState
            loading={!missing && !!params.draft && !batch}
            problem={null}
            onRetry={() => {}}
            what="This draft"
            emptyTitle={missing ? "This draft isn't here any more" : "Nothing to review"}
            emptyText="Go back to My Tools to add a tool."
          />
        )}
      </View>
    );
  }

  return (
    <ReviewCard
      key={current.key}
      item={current}
      position={items.indexOf(current) + 1}
      total={items.length}
      isLast={open.length === 1}
      options={options}
      onBack={leave}
      onDone={() => {}}
    />
  );
}
