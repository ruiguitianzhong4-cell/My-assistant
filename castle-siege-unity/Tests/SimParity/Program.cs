// ブラウザ版と同じ乱数・同じ操作で C# 版を動かし、経過を出力する(比較テスト用)
using System; using System.Linq; using System.Text; using System.Globalization; using CastleSiege;
class Program {
  static double Exp(double x){ double s=1,t=1; for(int i=1;i<=20;i++){ t=t*x/i; s+=t; } return s; }
  static void Main(string[] args){
    CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture; CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
    long seed=long.Parse(args[0]); int dif=int.Parse(args[1]); var deck=args[2].Split(',').ToList(); int steps=int.Parse(args[3]);
    double s=seed; Func<double> rnd=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
    Sim.Exp=Exp; var sim=new Sim(rnd); sim.Init(deck,dif);
    var sb=new StringBuilder(); sb.Append("wx="+sim.Wx+" cd="+string.Join(",",sim.CpuDeck)+"\n");
    int n=0; bool rr=Environment.GetEnvironmentVariable("BOT")=="rr"; // rr: デッキを順番に出す(バランス確認用)
    for(int i=0;i<steps&&!sim.Over;i++){
      if(rr){ var k=deck[n%deck.Count]; if(sim.AtLimit("p",k)) n++; else if(sim.Pc>=Cfg.U[k].Cost){ sim.PlayerSummon(k,0,60+(n*47)%240,470); n++; } }
      else foreach(var k in deck){ var D=Cfg.U[k]; if(sim.Pc>=D.Cost&&!sim.AtLimit("p",k)){ sim.PlayerSummon(k,0,60+(n*47)%240,470); n++; break; } }
      foreach(var k in deck) sim.CastU("p",k);
      sim.Step(0.03);
      if(i%50==0||sim.Over) sb.Append(Line(sim,i)+"\n");
    }
    sb.Append("end="+(sim.EndText??"-")+"\n"); Console.Write(sb.ToString());
    if(args.Length>4) Dump(sim,args[4]);
  }
  static void Dump(Sim sim,string path){
    var bg=new CastleSiege.Render.Canvas2D(); CastleSiege.Render.Painter.Background(bg);
    var fg=new CastleSiege.Render.Canvas2D(); CastleSiege.Render.Painter.Draw(fg,sim);
    var sb=new StringBuilder(); sb.Append("{\"tris\":[");
    bool first=true;
    foreach(var c in new[]{bg,fg}) foreach(var v in c.Tris){ if(!first)sb.Append(','); first=false; sb.Append(F(Math.Round(v.x,2))).Append(',').Append(F(Math.Round(v.y,2))).Append(',').Append(F(Math.Round(v.c.r,3))).Append(',').Append(F(Math.Round(v.c.g,3))).Append(',').Append(F(Math.Round(v.c.b,3))).Append(',').Append(F(Math.Round(v.c.a,3))); }
    sb.Append("],\"texts\":[");
    first=true; foreach(var t in fg.Texts){ if(!first)sb.Append(','); first=false; sb.Append("{\"t\":\""+t.text.Replace("\"","")+"\",\"x\":"+F(t.x)+",\"y\":"+F(t.y)+",\"s\":"+F(t.size)+",\"b\":"+(t.bold?"true":"false")+",\"c\":["+F(t.color.r)+","+F(t.color.g)+","+F(t.color.b)+","+F(t.color.a)+"],\"o\":"+(t.outline?"true":"false")+",\"oc\":["+F(t.outlineColor.r)+","+F(t.outlineColor.g)+","+F(t.outlineColor.b)+","+F(t.outlineColor.a)+"],\"ow\":"+F(t.outlineWidth)+"}"); }
    sb.Append("]}"); System.IO.File.WriteAllText(path,sb.ToString());
  }
  static string F(double v)=>v.ToString("R",CultureInfo.InvariantCulture);
  static string Line(Sim s,int i){ double sh=0,sx=0,sy=0; foreach(var u in s.Units){sh+=u.hp;sx+=u.x;sy+=u.y;}
    return i+" t="+F(s.T)+" hp="+F(s.Hp)+" pc="+F(s.Pc)+" cc="+F(s.Cc)+" n="+s.Units.Count+" sh="+F(sh)+" sx="+F(sx)+" sy="+F(sy)+" th="+string.Join("/",s.Th.Select(v=>F(v))); }
}
