import { useTheme } from "@/components/theme-provider";
import { useLocalProfile } from "@/hooks/use-local-profile";
import { Link } from "wouter";
import { Moon, Sun, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useTheme();
  const { profileId } = useLocalProfile();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-2xl items-center px-4 md:px-8">
          <Link href="/" className="flex items-center gap-2 mr-6 text-primary">
            <Activity className="h-6 w-6" />
            <span className="font-bold text-lg tracking-tight">NutriScore</span>
          </Link>
          
          <nav className="flex flex-1 items-center space-x-6 text-sm font-medium">
            {profileId && (
              <Link href={`/dashboard/${profileId}`} className="transition-colors hover:text-foreground/80 text-foreground/60">
                Dashboard
              </Link>
            )}
            <Link href="/demo" className="transition-colors hover:text-foreground/80 text-foreground/60">
              Demo Cart
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
            
            {profileId ? (
              <Link href={`/profile/${profileId}`} className="text-sm font-medium ml-4">
                <Button variant="outline" size="sm">Profile</Button>
              </Link>
            ) : (
              <Link href="/profile/setup" className="text-sm font-medium ml-4">
                <Button size="sm">Create Profile</Button>
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1 container max-w-screen-xl mx-auto px-4 md:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
