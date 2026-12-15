const vscode = require("vscode");
exports.activate = (ctx) => {
  const register = (name, fn) =>
    ctx.subscriptions.push(
      vscode.commands.registerCommand("vgenv." + name, fn),
    );
  register("clear", () => ctx.secrets.delete("key"));
  register("quote", async () => {
    const ui = vscode.window,
      editor = ui.activeTextEditor;
    const prompt = editor?.document.getText(editor.selection).trim();
    if (!prompt || prompt.length > 2000)
      return ui.showWarningMessage("Select 1–2,000 characters of prompt text.");
    if (
      (await ui.showInformationMessage(
        "Send the selected text to api.vgenv.com for a Base Swift 768p, 5 second quote?",
        { modal: true },
        "Quote",
      )) !== "Quote"
    )
      return;
    try {
      let key = await ctx.secrets.get("key");
      if (!key) {
        key = await ui.showInputBox({
          password: true,
          prompt: "vgenv API key (stored in VS Code SecretStorage)",
        });
        if (!key) return;
        await ctx.secrets.store("key", key);
      }
      const r = await fetch("https://api.vgenv.com/v3/videos/quote", {
        method: "POST",
        signal: AbortSignal.timeout(30000),
        redirect: "error",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "base",
          tier: "swift",
          duration: 5,
          resolution: "768p",
          aspect_ratio: "16:9",
          prompt,
        }),
      });
      if (!r.ok) {
        if (r.status === 401) await ctx.secrets.delete("key");
        return ui.showErrorMessage("vgenv HTTP " + r.status);
      }
      const { price } = await r.json();
      if (
        !Number.isSafeInteger(price.amount_micros) ||
        !["CNY", "USD"].includes(price.currency)
      )
        throw Error();
      return ui.showInformationMessage(
        "Swift · 5s · 768p — " +
          price.currency +
          " " +
          price.amount_micros / 1e6,
      );
    } catch {
      return ui.showErrorMessage(
        "Could not retrieve a quote. Check your connection and API key.",
      );
    }
  });
};
