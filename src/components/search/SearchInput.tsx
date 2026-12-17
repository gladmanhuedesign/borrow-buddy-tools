
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Search, Hammer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToolSearch } from "@/hooks/useToolSearch";
import { useToolPhotos } from "@/hooks/useToolPhotos";
import { cn } from "@/lib/utils";

export const SearchInput = ({ onNavigate }: { onNavigate?: () => void } = {}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const { data: searchResults = [], isLoading } = useToolSearch(
    searchTerm,
    searchTerm.length >= 2
  );

  const topResults = searchResults.slice(0, 5);
  const { photoFor } = useToolPhotos(
    topResults.map((t) => ({ imageUrl: t.image_url, toolType: t.tool_type })),
  );
  const photoUrl = (t: { image_url: string | null; tool_type: string | null }) =>
    photoFor({ imageUrl: t.image_url, toolType: t.tool_type }).url;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        resultsRef.current &&
        !resultsRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setShowResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showResults || topResults.length === 0) {
      if (e.key === "Enter" && searchTerm.trim()) {
        handleSearch();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex(prev => (prev < topResults.length - 1 ? prev + 1 : prev));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        e.preventDefault();
        const selected = topResults[selectedIndex];
        if (selectedIndex >= 0 && selected) {
          handleResultClick(selected.id);
        } else {
          handleSearch();
        }
        break;
      case "Escape":
        setShowResults(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleSearch = () => {
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
      setShowResults(false);
      inputRef.current?.blur();
      onNavigate?.();
    }
  };

  const handleResultClick = (toolId: string) => {
    navigate(`/tools/${toolId}`);
    setShowResults(false);
    setSearchTerm("");
    onNavigate?.();
  };

  const handleInputChange = (value: string) => {
    setSearchTerm(value);
    setSelectedIndex(-1);
    setShowResults(value.length >= 2);
  };

  return (
    <div className="relative w-full max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder="Search tools..."
          value={searchTerm}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (searchTerm.length >= 2) {
              setShowResults(true);
            }
          }}
          className="pl-10 pr-4 rounded-full border-transparent shadow-card"
        />
      </div>

      {showResults && (
        <div
          ref={resultsRef}
          className="absolute top-full left-0 right-0 mt-2 bg-popover rounded-lg shadow-elevated z-50 max-h-80 overflow-y-auto"
        >
          {isLoading ? (
            <div className="p-4 text-center text-muted-foreground">
              Searching...
            </div>
          ) : topResults.length > 0 ? (
            <>
              {topResults.map((tool, index) => (
                <button
                  key={tool.id}
                  onClick={() => handleResultClick(tool.id)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 text-left hover:bg-secondary transition-colors",
                    selectedIndex === index && "bg-secondary"
                  )}
                >
                  <div className="h-12 w-12 rounded-md overflow-hidden bg-muted shrink-0">
                    {photoUrl(tool) ? (
                      <img src={photoUrl(tool)!} alt={tool.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Hammer className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{tool.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {tool.group_name} • {tool.category_name || 'Uncategorized'}
                    </div>
                  </div>
                  <div className={cn(
                    "text-xs font-semibold px-2.5 py-1 rounded-full",
                    tool.status === 'available' ? "bg-brand-soft text-brand-strong" :
                    tool.status === 'borrowed' ? "bg-warning-soft text-warning" :
                    "bg-secondary text-foreground"
                  )}>
                    {tool.status}
                  </div>
                </button>
              ))}
              {searchResults.length > 5 && (
                <div className="border-t">
                  <Button
                    variant="ghost"
                    onClick={handleSearch}
                    className="w-full justify-center text-sm text-muted-foreground hover:text-foreground"
                  >
                    View all {searchResults.length} results
                  </Button>
                </div>
              )}
            </>
          ) : searchTerm.length >= 2 ? (
            <div className="p-4 text-center text-muted-foreground">
              No tools found for "{searchTerm}"
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
