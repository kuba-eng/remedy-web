# Remedy Cviky

Oddělený statický prototyp pro ověření návrhu. Není součástí produkčních rout ani rezervací. Pouze fiktivní profily. Rozpracované sestavy, historie i ručně vložené karty se ukládají do localStorage jednoho prohlížeče. Nepoužívejte pro klientská data.

Spuštění testů z kořene repozitáře

    node --test tools/remedy-cviky/planner.test.cjs

Pro lokální náhled zkopírujte do dist soukromé soubory cviky.png (čtvercový list 1254 × 1254, dvě fáze vedle sebe, tři cviky pod sebou) a vzor.pdf. Necommitujte je. Spusťte z adresáře tools/remedy-cviky příkaz python3 -m http.server 8080 --bind 127.0.0.1 --directory dist. Plně vybavená verze je nasazená samostatně v soukromém náhledu. Ikony pocházejí z Lucide, licence je v dist/lucide-LICENSE.txt.

Zkuste „bolest beder“ nebo „bedra, jen vleže“. Vyberte dávku, změňte pořadí a uložte kopii. Tisk přes prohlížeč používá A4. Ručně přidané YouTube klipy mají text a odkaz. Neprovádí se analýza videa, diagnostika ani automatické odesílání e-mailů. Před nasazením pro klienty je třeba oddělit data účtů na serveru, zavést přístupová práva, správu verzí a odborné schválení.
