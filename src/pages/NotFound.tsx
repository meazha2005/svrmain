import { Link } from "react-router-dom";
import Layout from "@/components/Layout";

const NotFound = () => {
  return (
    <Layout>
      <div className="flex min-h-[65vh] items-center justify-center bg-background px-4">
        <div className="text-center">
          <h1 className="mb-3 text-5xl font-greyhound text-primary">404</h1>
          <p className="mb-6 text-lg text-muted-foreground">Oops! Page not found</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center bg-primary text-primary-foreground px-6 py-3 rounded-xl font-medium"
          >
            Return to Home
          </Link>
        </div>
      </div>
    </Layout>
  );
};

export default NotFound;
