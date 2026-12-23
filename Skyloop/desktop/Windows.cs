using System;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.WinForms;
class Skyloop : Form {
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [STAThread] static void Main() {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.Run(new Skyloop());
    }
    readonly WebView2 web = new WebView2();
    Skyloop() {
        Text="跃环疾驰 · Skyloop";
        Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;
        ClientSize=new System.Drawing.Size(Math.Min(1280,Screen.PrimaryScreen.WorkingArea.Width-30),Math.Min(800,Screen.PrimaryScreen.WorkingArea.Height-70));
        MinimumSize=new System.Drawing.Size(770,540);
        web.Dock=DockStyle.Fill;
        Controls.Add(web);
        Shown+=async delegate {
            bool test=Array.IndexOf(Environment.GetCommandLineArgs(),"--smoke")>=0;
            try {
                web.CreationProperties=new CoreWebView2CreationProperties{ UserDataFolder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Skyloop","WebView2") };
                await web.EnsureCoreWebView2Async(null);
                web.CoreWebView2.Settings.AreDefaultContextMenusEnabled=false;
                web.CoreWebView2.Settings.IsZoomControlEnabled=false;
                web.CoreWebView2.NewWindowRequested+=(sender,e)=>e.Handled=true;
                web.NavigationCompleted+=async (sender,e)=>{
                    web.Focus();
                    if(test){
                        var result=await web.ExecuteScriptAsync("(()=>{draw(0);begin();for(let i=0;i<3600&&phase!=='lost';i++)step(1/120);return [render.info.render.calls,phase,eaten,document.getElementById('loss').open]})()");
                        Console.WriteLine(result);
                        Environment.ExitCode=result.Contains("lost")&&result.Contains("true")?0:3;
                        Close();
                    }
                };
                using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("Skyloop.html")))web.NavigateToString(reader.ReadToEnd());
            } catch(Exception ex) {
                if(test){Console.WriteLine(ex);Environment.ExitCode=2;}
                else MessageBox.Show("无法载入游戏。请检查 Microsoft Edge WebView2 Runtime。\n"+ex.Message);
                Close();
            }
        };
    }
}
