import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, Search, CheckCircle, XCircle } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const VerifyCertificate = () => {
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code") || "");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (searchParams.get("code")) verify(searchParams.get("code")!);
  }, []);

  const verify = async (certCode?: string) => {
    const c = (certCode || code).trim().toUpperCase();
    if (!c) return;
    setLoading(true);
    setSearched(true);
    const { data } = await supabase.rpc("verify_certificate", { _certificate_code: c });
    setResult(data && data.length > 0 ? data[0] : { valid: false });
    setLoading(false);
  };

  return (
    <Layout>
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="text-center mb-8">
          <Award className="mx-auto h-12 w-12 text-primary mb-3" />
          <h1 className="text-2xl font-bold text-foreground">Verify Certificate</h1>
          <p className="text-muted-foreground mt-1">Enter a certificate ID to verify its authenticity</p>
        </div>

        <div className="flex gap-2 mb-8">
          <Input placeholder="Enter certificate code (e.g. CERT-XXXXXXXX)" value={code}
            onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && verify()} className="text-center uppercase" />
          <Button onClick={() => verify()} disabled={loading} className="gap-2">
            <Search className="h-4 w-4" /> Verify
          </Button>
        </div>

        {loading && <div className="flex justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>}

        {searched && !loading && result && (
          <div className={`rounded-xl border p-6 text-center ${result.valid ? "border-emerald-500/50 bg-emerald-500/5" : "border-destructive/50 bg-destructive/5"}`}>
            {result.valid ? (
              <>
                <CheckCircle className="mx-auto h-12 w-12 text-emerald-500 mb-3" />
                <h2 className="text-xl font-bold text-foreground">Certificate Verified ✓</h2>
                <div className="mt-4 space-y-2 text-sm">
                  <p><span className="text-muted-foreground">Student:</span> <span className="text-foreground font-medium">{result.user_name}</span></p>
                  <p><span className="text-muted-foreground">Course:</span> <span className="text-foreground font-medium">{result.course_title}</span></p>
                  <p><span className="text-muted-foreground">Instructor:</span> <span className="text-foreground font-medium">{result.instructor_name}</span></p>
                  <p><span className="text-muted-foreground">Issued:</span> <span className="text-foreground">{new Date(result.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span></p>
                  <p><span className="text-muted-foreground">Certificate ID:</span> <span className="text-foreground font-mono text-xs">{result.certificate_code}</span></p>
                  <p className="text-muted-foreground text-xs mt-2">Organization: StreamVibe Academy</p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="mx-auto h-12 w-12 text-destructive mb-3" />
                <h2 className="text-xl font-bold text-foreground">Certificate Not Found</h2>
                <p className="text-sm text-muted-foreground mt-2">The certificate code you entered is invalid or does not exist.</p>
              </>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default VerifyCertificate;
