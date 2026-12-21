import { createContext, useCallback, useContext, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Camera, ChevronRight, Images, PencilLine, type LucideIcon } from "lucide-react";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { addPhotos, retake as retakePhoto } from "@/hooks/useToolDrafts";
import { useNavigate } from "@/lib/router-compat";
import { cn } from "@/lib/utils";
import { MAX_PHOTOS_PER_PICK, PHOTO_ACCEPT, isPhotoFile } from "@/utils/preparePhoto";

interface AddTools {
  /** Opens the "Add tools" sheet with the three ways to add. */
  open: () => void;
  /** Opens the phone's camera. With a batch, the shot joins it; without, a new batch starts. */
  takePhoto: (batchId?: string) => void;
  /** Opens the photo library (up to 20 photos). */
  choosePhotos: (batchId?: string) => void;
  /** Opens a blank card to type the details by hand. */
  addWithoutPhoto: () => void;
  /** Replaces the photo of one card. */
  retake: (key: string) => void;
}

const AddToolsContext = createContext<AddTools | null>(null);

/** The add-tool actions. Outside the signed-in layout, "open" simply leads to the add-tool page. */
export function useAddTools(): AddTools {
  const context = useContext(AddToolsContext);
  const navigate = useNavigate();
  return useMemo(() => {
    if (context) return context;
    const go = () => navigate("/tools/add");
    return { open: go, takePhoto: go, choosePhotos: go, addWithoutPhoto: go, retake: go };
  }, [context, navigate]);
}

const Choice = ({
  icon: Icon,
  title,
  text,
  primary,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  primary?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "grid min-h-[72px] w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl bg-card p-4 text-left shadow-card transition-colors hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
      primary && "ring-2 ring-brand",
    )}
  >
    <span
      className={cn(
        "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
        primary ? "bg-brand text-brand-foreground" : "bg-brand-soft text-brand-strong",
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className="min-w-0">
      <span className="block font-bold">{title}</span>
      <span className="block text-sm text-muted-foreground">{text}</span>
    </span>
    <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
  </button>
);

/** The three ways to add tools; shown in the sheet and on the add-tool page itself. */
export const AddToolsChoices = () => {
  const { takePhoto, choosePhotos, addWithoutPhoto } = useAddTools();
  return (
    <div className="space-y-3">
      <Choice
        primary
        icon={Camera}
        title="Take photos"
        text="Snap one tool, or keep going for a whole shelf. AI fills in the details."
        onClick={() => takePhoto()}
      />
      <Choice
        icon={Images}
        title="Choose from photos"
        text={`Pick up to ${MAX_PHOTOS_PER_PICK} photos you already have.`}
        onClick={() => choosePhotos()}
      />
      <Choice icon={PencilLine} title="Add without a photo" text="Type the details yourself." onClick={addWithoutPhoto} />
    </div>
  );
};

export const AddToolsProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [sheetOpen, setSheetOpen] = useState(false);
  const cameraInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);
  const retakeInput = useRef<HTMLInputElement>(null);
  // What the picker that is open right now is for.
  const target = useRef<{ batchId?: string | undefined; retakeKey?: string | undefined }>({});

  const takePhoto = useCallback((batchId?: string) => {
    target.current = { batchId };
    cameraInput.current?.click();
  }, []);
  const choosePhotos = useCallback((batchId?: string) => {
    target.current = { batchId };
    libraryInput.current?.click();
  }, []);
  const retake = useCallback((key: string) => {
    target.current = { retakeKey: key };
    retakeInput.current?.click();
  }, []);
  const addWithoutPhoto = useCallback(() => {
    setSheetOpen(false);
    navigate("/tools/add?manual=1");
  }, [navigate]);
  const open = useCallback(() => setSheetOpen(true), []);

  const onPicked = (source: "camera" | "library") => (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!currentUser || picked.length === 0) return;

    const photos = picked.filter(isPhotoFile);
    if (photos.length === 0) {
      toast({ title: "That isn't a photo", description: "Choose a photo of your tool.", variant: "destructive" });
      return;
    }
    if (photos.length > MAX_PHOTOS_PER_PICK) {
      toast({
        title: `Only the first ${MAX_PHOTOS_PER_PICK} photos were added`,
        description: "You can add the rest afterwards.",
      });
    }
    const files = photos.slice(0, MAX_PHOTOS_PER_PICK);

    const existing = target.current.batchId;
    const batchId = existing ?? crypto.randomUUID();
    addPhotos(currentUser.id, batchId, files);
    setSheetOpen(false);
    if (!existing) {
      const view = source === "camera" ? "tray" : files.length === 1 ? "review" : "queue";
      navigate(`/tools/add?batch=${batchId}&view=${view}`);
    }
  };

  const onRetaken = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const key = target.current.retakeKey;
    if (!currentUser || !file || !key) return;
    if (!isPhotoFile(file)) {
      toast({ title: "That isn't a photo", description: "Choose a photo of your tool.", variant: "destructive" });
      return;
    }
    void retakePhoto(key, currentUser.id, file);
  };

  const value = useMemo<AddTools>(
    () => ({ open, takePhoto, choosePhotos, addWithoutPhoto, retake }),
    [open, takePhoto, choosePhotos, addWithoutPhoto, retake],
  );

  return (
    <AddToolsContext.Provider value={value}>
      {children}

      {/* One picker per job, so "one photo" and "many photos" never share settings. */}
      <input
        ref={cameraInput}
        type="file"
        accept={PHOTO_ACCEPT}
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="add-tools-camera"
        onChange={onPicked("camera")}
      />
      <input
        ref={libraryInput}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="add-tools-library"
        onChange={onPicked("library")}
      />
      <input
        ref={retakeInput}
        type="file"
        accept={PHOTO_ACCEPT}
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="add-tools-retake"
        onChange={onRetaken}
      />

      <Drawer open={sheetOpen} onOpenChange={setSheetOpen} shouldScaleBackground={false}>
        <DrawerContent className="mx-auto max-w-xl rounded-t-[28px] bg-background">
          <DrawerHeader className="px-5 pb-2 pt-5 text-left">
            <DrawerTitle className="text-2xl font-extrabold">Add tools</DrawerTitle>
            <DrawerDescription>One at a time or a whole shelf. You check every tool before it's saved.</DrawerDescription>
          </DrawerHeader>
          <div className="px-5 pt-2" style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}>
            <AddToolsChoices />
          </div>
        </DrawerContent>
      </Drawer>
    </AddToolsContext.Provider>
  );
};
