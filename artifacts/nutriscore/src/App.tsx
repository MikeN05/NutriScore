import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import ProfileSetup from "@/pages/profile-setup";
import ProfilePage from "@/pages/profile";
import Dashboard from "@/pages/dashboard";
import AnalysisPage from "@/pages/analysis";
import Demo from "@/pages/demo";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/profile/setup" component={ProfileSetup} />
        <Route path="/profile/:id" component={ProfilePage} />
        <Route path="/dashboard/:profileId" component={Dashboard} />
        <Route path="/analysis/:id" component={AnalysisPage} />
        <Route path="/demo" component={Demo} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="nutriscore-theme">
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
