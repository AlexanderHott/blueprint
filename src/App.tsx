import { Suspense, useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "./assets/vite.svg";
import heroImg from "./assets/hero.png";
import "./App.css";
import { createOllama } from "ai-sdk-ollama/browser";
import { generateText, jsonSchema, Output } from "ai";
import {
  mutationOptions,
  queryOptions,
  useMutation,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Ollama } from "ollama";

// function App() {
//   const [count, setCount] = useState(0);

//   return (
//     <>
//       <section id="center">
//         <div className="hero">
//           <img src={heroImg} className="base" width="170" height="179" alt="" />
//           <img src={reactLogo} className="framework" alt="React logo" />
//           <img src={viteLogo} className="vite" alt="Vite logo" />
//         </div>
//         <div>
//           <h1>Get started</h1>
//           <p>
//             Edit <code>src/App.tsx</code> and save to test <code>HMR</code>
//           </p>
//         </div>
//         <button className="counter" onClick={() => setCount((count) => count + 1)}>
//           Count is {count}
//         </button>
//       </section>

//       <div className="ticks"></div>

//       <section id="next-steps">
//         <div id="docs">
//           <svg className="icon" role="presentation" aria-hidden="true">
//             <use href="/icons.svg#documentation-icon"></use>
//           </svg>
//           <h2>Documentation</h2>
//           <p>Your questions, answered</p>
//           <ul>
//             <li>
//               <a href="https://vite.dev/" target="_blank">
//                 <img className="logo" src={viteLogo} alt="" />
//                 Explore Vite
//               </a>
//             </li>
//             <li>
//               <a href="https://react.dev/" target="_blank">
//                 <img className="button-icon" src={reactLogo} alt="" />
//                 Learn more
//               </a>
//             </li>
//           </ul>
//         </div>
//         <div id="social">
//           <svg className="icon" role="presentation" aria-hidden="true">
//             <use href="/icons.svg#social-icon"></use>
//           </svg>
//           <h2>Connect with us</h2>
//           <p>Join the Vite community</p>
//           <ul>
//             <li>
//               <a href="https://github.com/vitejs/vite" target="_blank">
//                 <svg className="button-icon" role="presentation" aria-hidden="true">
//                   <use href="/icons.svg#github-icon"></use>
//                 </svg>
//                 GitHub
//               </a>
//             </li>
//             <li>
//               <a href="https://chat.vite.dev/" target="_blank">
//                 <svg className="button-icon" role="presentation" aria-hidden="true">
//                   <use href="/icons.svg#discord-icon"></use>
//                 </svg>
//                 Discord
//               </a>
//             </li>
//             <li>
//               <a href="https://x.com/vite_js" target="_blank">
//                 <svg className="button-icon" role="presentation" aria-hidden="true">
//                   <use href="/icons.svg#x-icon"></use>
//                 </svg>
//                 X.com
//               </a>
//             </li>
//             <li>
//               <a href="https://bsky.app/profile/vite.dev" target="_blank">
//                 <svg className="button-icon" role="presentation" aria-hidden="true">
//                   <use href="/icons.svg#bluesky-icon"></use>
//                 </svg>
//                 Bluesky
//               </a>
//             </li>
//           </ul>
//         </div>
//       </section>

//       <div className="ticks"></div>
//       <section id="spacer"></section>
//     </>
//   );
// }

const ollama = createOllama({});

const ollamaClient = new Ollama();

const api = {
  listModels: () =>
    queryOptions({
      queryKey: ["listModels"],
      queryFn: async () => {
        return ollamaClient.list();
      },
    }),

  generateSchemaInstance: () =>
    mutationOptions({
      mutationFn: async ({ prompt, schemaUrl }: { prompt: string; schemaUrl: string }) => {
        const json = await fetch(schemaUrl).then((res) => res.json());
        const schema = jsonSchema(json);
        const examples = [] as string[];

        const result = await generateText({
          model: ollama("llama3.2"),
          system: `Output only raw valid JSON, no explanation, no expressions, no \`\`\`.

The JSON must conform to this schema:
${JSON.stringify(json, null, 2)}`,
          prompt,
          output: Output.object({ schema }),
          //           prompt: `Generate a workload spec with 1m inserts, 500k reads and 500k merges.

          // Use 16 bytes for keys and 1024 bytes for values. Use a beta distribution with alpha = 0.2 and beta = 0.5

          // Here is an example of the exact JSON format to output:

          // ${examples.map((example) => `<example>\n${JSON.stringify(example, null, 2)}\n</example>`).join("\n\n")}

          // Output a similar JSON object. The sections array must not be empty.`,
          //           prompt: "hello",
        });

        return result.output;
      },
    }),
};

function App() {
  return (
    <div>
      <button
        className="counter"
        onClick={async () => {
          const result = await generateText({
            model: ollama("llama3.2"),
            prompt: "hello",
          });
          console.log({ result });
        }}
      >
        do the thing
      </button>
      <Suspense fallback={<div>loading models...</div>}>
        <ModelList />
      </Suspense>
    </div>
  );
}

function ModelList() {
  const { data: models } = useSuspenseQuery(api.listModels());
  const [schemaUrl, setSchemaUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [output, setOutput] = useState();
  const generateMutation = useMutation(api.generateSchemaInstance());

  return (
    <>
      <ul>
        {models.models.map((model) => (
          <li key={model.name} style={{ textAlign: "start" }}>
            <pre>{JSON.stringify(model, null, 2)}</pre>
          </li>
        ))}
      </ul>
      <input value={schemaUrl} onChange={(e) => setSchemaUrl(e.target.value)} />
      <textarea id="prompt-input" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      <button
        disabled={generateMutation.isPending}
        onClick={async () => {
          const result = await generateMutation.mutateAsync({ prompt, schemaUrl });
          setOutput(result);
        }}
      >
        send prompt
      </button>
      <code>
        <pre>{JSON.stringify(output, null, 2)}</pre>
      </code>
    </>
  );
}

export default App;
