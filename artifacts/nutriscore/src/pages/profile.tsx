import { useParams } from "wouter";
import { useGetProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { User, Activity, Heart, Target, BarChart2 } from "lucide-react";

const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: "Sedentary",
  light: "Light",
  moderate: "Moderate",
  active: "Active",
  very_active: "Very Active",
};

export default function ProfilePage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);

  const { data: profile, isLoading } = useGetProfile(id, {
    query: { enabled: !!id, queryKey: getGetProfileQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <User className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">Profile not found</h2>
        <Link href="/profile/setup">
          <Button>Create a Profile</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6" data-testid="profile-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{profile.firstName}'s Profile</h1>
          <p className="text-muted-foreground text-sm">Member since {new Date(profile.createdAt).toLocaleDateString()}</p>
        </div>
        <Link href={`/dashboard/${profile.id}`}>
          <Button variant="outline" className="gap-2" data-testid="button-view-dashboard">
            <BarChart2 className="h-4 w-4" /> Dashboard
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4 text-primary" /> Basic Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              ["Age", `${profile.age} years`],
              ["Gender", profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1)],
              ["Height", `${profile.height} cm`],
              ["Weight", `${profile.weight} kg`],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-muted-foreground text-xs">{k}</p>
                <p className="font-medium" data-testid={`profile-${k?.toLowerCase()}`}>{v}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" /> Activity Level
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Badge className="bg-primary text-primary-foreground">
            {ACTIVITY_LABELS[profile.activityLevel] ?? profile.activityLevel}
          </Badge>
        </CardContent>
      </Card>

      {profile.healthConditions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Heart className="h-4 w-4 text-destructive" /> Health Conditions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {profile.healthConditions.map((c) => (
                <Badge key={c} variant="secondary" data-testid={`condition-${c}`}>{c}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {profile.healthGoals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" /> Health Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {profile.healthGoals.map((g) => (
                <Badge key={g} variant="outline" data-testid={`goal-${g}`}>{g}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {profile.allergies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Allergies</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {profile.allergies.map((a) => (
                <Badge key={a} variant="destructive">{a}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {profile.dietaryPreferences.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dietary Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {profile.dietaryPreferences.map((p) => (
                <Badge key={p} variant="secondary">{p}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
