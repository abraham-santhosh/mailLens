import { useGoogleLogin } from "@react-oauth/google";

export default function Auth({ onLogin }) {
  const login = useGoogleLogin({
      scope:
"openid email profile https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.send",

    onSuccess: async (tokenResponse) => {
      console.log("Login Successful");
      console.log(tokenResponse);

      // Save the access token
      localStorage.setItem(
        "gmail_access_token",
        tokenResponse.access_token
      );

      // Move to the Dashboard
      onLogin();
    },

    onError: () => {
      console.log("Login Failed");
    },
  });

  return (
    <div className="flex h-screen items-center justify-center bg-[#07090D]">
      <div className="rounded-3xl border border-zinc-800 bg-[#0C0F14] p-10 shadow-2xl">
        <h1 className="mb-6 text-3xl font-bold text-white">
          Welcome to MailLens
        </h1>

        <button
          onClick={() => login()}
          className="rounded-xl bg-white px-6 py-3 font-semibold text-black transition hover:scale-[1.02]"
        >
          Sign in with Google
        </button>
      </div>
    </div>
  );
}