import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck, AlertTriangle, RefreshCcw } from "lucide-react";
import { useLocalProfile } from "@/hooks/use-local-profile";

export default function Home() {
  const { profileId } = useLocalProfile();

  return (
    <div className="flex flex-col gap-16 pb-16">
      <section className="flex flex-col items-center text-center space-y-8 pt-12 md:pt-24">
        <div className="space-y-4 max-w-3xl">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground">
            A precise nutritionist,<br/>
            <span className="text-primary">in your pocket.</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Analyze your grocery cart before you check out. Get a personalized health score, intelligent warnings, and smarter swap recommendations based on your unique health profile.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4">
          {profileId ? (
            <Link href={`/dashboard/${profileId}`}>
              <Button size="lg" className="gap-2">
                Go to Dashboard <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <Link href="/profile/setup">
              <Button size="lg" className="gap-2">
                Create Health Profile <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          )}
          <Link href="/demo">
            <Button size="lg" variant="outline">
              Try Demo Cart
            </Button>
          </Link>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto w-full">
        <div className="flex flex-col items-center text-center p-6 bg-card border rounded-xl shadow-sm">
          <div className="p-3 bg-primary/10 rounded-full mb-4">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Cart Health Score</h3>
          <p className="text-muted-foreground text-sm">Instantly see how your entire cart aligns with your health goals, rated from 0 to 100.</p>
        </div>

        <div className="flex flex-col items-center text-center p-6 bg-card border rounded-xl shadow-sm">
          <div className="p-3 bg-destructive/10 rounded-full mb-4">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Personalized Warnings</h3>
          <p className="text-muted-foreground text-sm">Alerts for high sodium, added sugars, or ingredients that conflict with your allergies and conditions.</p>
        </div>

        <div className="flex flex-col items-center text-center p-6 bg-card border rounded-xl shadow-sm">
          <div className="p-3 bg-accent/10 rounded-full mb-4">
            <RefreshCcw className="h-6 w-6 text-accent-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Smart Swaps</h3>
          <p className="text-muted-foreground text-sm">Actionable recommendations to replace poor choices with healthier alternatives before you buy.</p>
        </div>
      </section>
    </div>
  );
}
