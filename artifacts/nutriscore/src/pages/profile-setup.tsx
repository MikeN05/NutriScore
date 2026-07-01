import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateProfile } from "@workspace/api-client-react";
import { useLocalProfile } from "@/hooks/use-local-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { ChevronRight, ChevronLeft, User, Heart, Target } from "lucide-react";

const HEALTH_CONDITIONS = [
  "Diabetes", "Hypertension", "Heart Disease", "High Cholesterol",
  "Obesity", "Kidney Disease", "Pregnancy", "Weak Immunity", "General Healthy Lifestyle",
];

const DIETARY_PREFERENCES = [
  "Vegetarian", "Vegan", "Gluten-Free", "Dairy-Free",
  "Halal", "Kosher", "Low-Carb", "Keto", "Paleo",
];

const HEALTH_GOALS = [
  "Lose Weight", "Build Muscle", "Improve Heart Health", "Manage Blood Sugar",
  "Lower Blood Pressure", "Boost Energy", "Improve Digestion", "Reduce Inflammation",
];

const stepOneSchema = z.object({
  firstName: z.string().min(1, "Name is required"),
  age: z.coerce.number().min(1).max(120),
  gender: z.enum(["male", "female", "other"]),
  height: z.coerce.number().min(50).max(300),
  weight: z.coerce.number().min(10).max(500),
  activityLevel: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
});

type StepOneValues = z.infer<typeof stepOneSchema>;

const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: "Sedentary (little or no exercise)",
  light: "Light (exercise 1–3 days/week)",
  moderate: "Moderate (exercise 3–5 days/week)",
  active: "Active (exercise 6–7 days/week)",
  very_active: "Very Active (hard exercise daily)",
};

export default function ProfileSetup() {
  const [step, setStep] = useState(1);
  const [stepOneData, setStepOneData] = useState<StepOneValues | null>(null);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [selectedDietary, setSelectedDietary] = useState<string[]>([]);
  const [allergiesText, setAllergiesText] = useState("");
  const [restrictionsText, setRestrictionsText] = useState("");

  const [, setLocation] = useLocation();
  const { saveProfileId } = useLocalProfile();
  const { toast } = useToast();
  const createProfile = useCreateProfile();

  const form = useForm<StepOneValues>({
    resolver: zodResolver(stepOneSchema),
    defaultValues: { firstName: "", age: 30, gender: "other", height: 170, weight: 70, activityLevel: "moderate" },
  });

  const STEPS = [
    { label: "Basic Info", icon: User },
    { label: "Health", icon: Heart },
    { label: "Goals", icon: Target },
  ];

  function toggleItem(list: string[], setList: (v: string[]) => void, item: string) {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  }

  async function handleSubmit() {
    if (!stepOneData) return;

    const allergies = allergiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const medicalRestrictions = restrictionsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    createProfile.mutate(
      {
        data: {
          ...stepOneData,
          healthConditions: selectedConditions,
          dietaryPreferences: selectedDietary,
          healthGoals: selectedGoals.length ? selectedGoals : ["General Healthy Lifestyle"],
          allergies,
          medicalRestrictions,
        },
      },
      {
        onSuccess: (profile) => {
          saveProfileId(profile.id);
          toast({ title: "Profile created!", description: `Welcome, ${profile.firstName}.` });
          setLocation(`/dashboard/${profile.id}`);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to create profile. Please try again.", variant: "destructive" });
        },
      },
    );
  }

  async function handleStepOne(data: StepOneValues) {
    setStepOneData(data);
    setStep(2);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-1">Create Your Health Profile</h1>
        <p className="text-muted-foreground text-sm">
          Your profile personalizes every cart analysis. All data stays on your device and our server.
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-4 mb-8">
        {STEPS.map((s, i) => {
          const StepIcon = s.icon;
          const num = i + 1;
          const isActive = step === num;
          const isDone = step > num;
          return (
            <div key={num} className="flex items-center gap-2">
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors ${
                  isDone
                    ? "bg-primary text-primary-foreground"
                    : isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <StepIcon className="h-4 w-4" />
              </div>
              <span className={`text-sm font-medium ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                {s.label}
              </span>
              {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border ml-2 w-8" />}
            </div>
          );
        })}
      </div>
      <Progress value={(step / STEPS.length) * 100} className="mb-8 h-1" />

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Tell us about yourself so we can calibrate your nutrition needs.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(handleStepOne)} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" data-testid="input-firstName" placeholder="Your name" {...form.register("firstName")} />
                  {form.formState.errors.firstName && (
                    <p className="text-xs text-destructive">{form.formState.errors.firstName.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="age">Age</Label>
                  <Input id="age" data-testid="input-age" type="number" {...form.register("age")} />
                </div>

                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select
                    onValueChange={(v) => form.setValue("gender", v as "male" | "female" | "other")}
                    defaultValue="other"
                  >
                    <SelectTrigger data-testid="select-gender">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input id="height" data-testid="input-height" type="number" {...form.register("height")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input id="weight" data-testid="input-weight" type="number" {...form.register("weight")} />
                </div>

                <div className="col-span-2 space-y-1.5">
                  <Label>Activity Level</Label>
                  <Select
                    onValueChange={(v) => form.setValue("activityLevel", v as StepOneValues["activityLevel"])}
                    defaultValue="moderate"
                  >
                    <SelectTrigger data-testid="select-activity">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ACTIVITY_LABELS).map(([val, label]) => (
                        <SelectItem key={val} value={val}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button type="submit" className="w-full gap-2" data-testid="button-next-step1">
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Health Conditions */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Health Conditions</CardTitle>
            <CardDescription>
              Select any conditions you have. This personalizes warnings and recommendations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-sm font-medium mb-3">Health Conditions</p>
              <div className="grid grid-cols-2 gap-3">
                {HEALTH_CONDITIONS.map((condition) => (
                  <label
                    key={condition}
                    className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted transition-colors"
                    data-testid={`checkbox-condition-${condition}`}
                  >
                    <Checkbox
                      checked={selectedConditions.includes(condition)}
                      onCheckedChange={() => toggleItem(selectedConditions, setSelectedConditions, condition)}
                    />
                    <span className="text-sm">{condition}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="allergies">Allergies (comma-separated)</Label>
              <Input
                id="allergies"
                data-testid="input-allergies"
                placeholder="e.g. peanuts, shellfish, gluten"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="restrictions">Medical Restrictions (comma-separated)</Label>
              <Input
                id="restrictions"
                data-testid="input-restrictions"
                placeholder="e.g. no alcohol, no caffeine"
                value={restrictionsText}
                onChange={(e) => setRestrictionsText(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="gap-2" onClick={() => setStep(1)} data-testid="button-back-step2">
                <ChevronLeft className="h-4 w-4" /> Back
              </Button>
              <Button className="flex-1 gap-2" onClick={() => setStep(3)} data-testid="button-next-step2">
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Goals & Preferences */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Goals and Preferences</CardTitle>
            <CardDescription>What are you trying to achieve? What do you prefer to eat?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-sm font-medium mb-3">Health Goals</p>
              <div className="grid grid-cols-2 gap-3">
                {HEALTH_GOALS.map((goal) => (
                  <label
                    key={goal}
                    className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted transition-colors"
                    data-testid={`checkbox-goal-${goal}`}
                  >
                    <Checkbox
                      checked={selectedGoals.includes(goal)}
                      onCheckedChange={() => toggleItem(selectedGoals, setSelectedGoals, goal)}
                    />
                    <span className="text-sm">{goal}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium mb-3">Dietary Preferences</p>
              <div className="grid grid-cols-2 gap-3">
                {DIETARY_PREFERENCES.map((pref) => (
                  <label
                    key={pref}
                    className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted transition-colors"
                    data-testid={`checkbox-dietary-${pref}`}
                  >
                    <Checkbox
                      checked={selectedDietary.includes(pref)}
                      onCheckedChange={() => toggleItem(selectedDietary, setSelectedDietary, pref)}
                    />
                    <span className="text-sm">{pref}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="gap-2" onClick={() => setStep(2)} data-testid="button-back-step3">
                <ChevronLeft className="h-4 w-4" /> Back
              </Button>
              <Button
                className="flex-1 gap-2"
                onClick={handleSubmit}
                disabled={createProfile.isPending}
                data-testid="button-submit-profile"
              >
                {createProfile.isPending ? "Creating..." : "Create Profile"}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
