import { useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useMarket } from "./store";
import { Modal } from "./ui";
import { photo, toman, statuses, type Product, type Status } from "./types";

export function Admin(){
  const {s,change,notify}=useMarket();
  const [tab,setTab]=useState("Overview"),[edit,setEdit]=useState<Product|null>(null);
  const [remove,setRemove]=useState<Product|null>(null),[customer,setCustomer]=useState("");
  const cats=[...new Set(s.products.map(p=>p.category))];
  const valid=s.orders.filter(o=>o.status!=="Refunded");
  const revenue=valid.reduce((a,o)=>a+o.total,0);
  const chart=Array.from({length:7},(_,i)=>{
    const day=new Date();day.setDate(day.getDate()-6+i);
    return {day:day.toLocaleDateString("en-US",{weekday:"short"}),
      Toman:valid.filter(o=>new Date(o.date).toDateString()===day.toDateString()).reduce((a,o)=>a+o.total,0)};
  });
  function fresh():Product{return {id:`custom-${crypto.randomUUID()}`,name:"",brand:"NOVA",category:cats[0]||"Lifestyle",
    price:0,was:0,stock:1,rating:0,count:0,images:[s.products[0]?.images[0]||"media/product.jpg"],
    description:"",variants:["Standard"],specs:{},reviews:[],tag:"New arrival"};}
  return <><div className="admin-heading"><small className="kicker">OPERATIONS / LOCAL WORKSPACE</small><h1>NOVA Admin</h1>
    <p>Public portfolio sandbox. Changes affect this browser only.</p></div>
    <div className="listing"><aside className="panel sidenav">{["Overview","Products","Collections","Orders","Customers","Marketing"].map(k=>
      <button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{k}</button>)}</aside><section>
      {tab==="Overview"&&<>
        <div className="stats">{[["Demo revenue",toman(revenue)],["Orders",s.orders.length],["Customers",s.profiles.length],["Products",s.products.length]].map(([k,v])=>
          <div className="panel" key={k}><small>{k}</small><h2>{v}</h2></div>)}</div>
        <div className="panel"><h2>Seven-day sales</h2><p className="muted">Order totals excluding refunded orders · Toman</p>
          <div style={{height:240}}><ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart}><XAxis dataKey="day" tick={{fill:"currentColor"}}/><YAxis width={56} tick={{fill:"currentColor"}} tickFormatter={(v:number)=>`${Math.round(v/1000000)}M`}/><Tooltip contentStyle={{background:"var(--nova-surface,#fff)",color:"var(--nova-text,#111)",border:"1px solid var(--nova-border,#ccc)"}}/><Bar dataKey="Toman" fill="#c2417a" radius={[5,5,0,0]}/></BarChart>
          </ResponsiveContainer></div></div>
        <section className="panel"><h2>Recent orders</h2>{s.orders.slice(0,5).map(o=><div className="fact" key={o.id}>
          <Link to={`/order/${o.id}`}>{o.id}</Link><span>{o.status} · {toman(o.total)}</span></div>)}</section></>}
      {tab==="Products"&&<div className="panel"><div className="row between"><h2>Product inventory</h2>
        <button className="primary" onClick={()=>setEdit(fresh())}>Add product</button></div>
        {s.products.map(p=><div className="adminline" key={p.id}><img className="mini" src={photo(p.images[0])} alt=""/>
          <div><b>{p.name}</b><br/><small>{p.category} · {toman(p.price)} · {p.stock} in stock</small></div>
          <button aria-label={`Edit ${p.name}`} onClick={()=>setEdit(p)}>Edit</button><button aria-label={`Delete ${p.name}`} onClick={()=>setRemove(p)}>Delete</button></div>)}</div>}
      {tab==="Collections"&&<div className="panel"><h2>Collections</h2><p>Collections are derived from products. Rename a collection here, or create one in the product editor.</p>
        {cats.map(c=><form className="fact" key={c} onSubmit={e=>{e.preventDefault();
          const name=String(new FormData(e.currentTarget).get("name")).trim();
          if(!name)return notify("Collection name cannot be empty.");
          if(name!==c&&cats.some(other=>other.toLowerCase()===name.toLowerCase())&&
            !window.confirm(`"${name}" already exists. Merge "${c}" into it?`))return;
          change(v=>({...v,products:v.products.map(p=>p.category===c?{...p,category:name}:p)}));notify("Collection updated.");}}>
          <label>{c}<input name="name" defaultValue={c} required/></label><button>Rename</button></form>)}</div>}
      {tab==="Orders"&&<div className="panel"><h2>Order management</h2>{s.orders.map(o=><div className="fact" key={o.id}>
        <div><Link to={`/order/${o.id}`}>{o.id}</Link><br/><small>{o.alias} · {toman(o.total)}</small></div>
        <label>Status<select value={o.status} onChange={e=>{const status=e.target.value as Status;
          change(v=>{
            const order=v.orders.find(x=>x.id===o.id);
            if(!order||order.status===status)return v;
            const direction=status==="Refunded"?1:order.status==="Refunded"?-1:0;
            const products=direction===0?v.products:v.products.map(p=>{
              const qty=order.items.filter(item=>item.productId===p.id)
                .reduce((sum,item)=>sum+item.qty,0);
              return qty?{...p,stock:Math.max(0,p.stock+direction*qty)}:p;});
            return {...v,products,orders:v.orders.map(x=>x.id===o.id?{...x,status}:x)};});
          notify(status==="Refunded"?"Order refunded; stock restored.":"Order status updated.");}}>
          {statuses.map(x=><option key={x}>{x}</option>)}</select></label></div>)}</div>}
      {tab==="Customers"&&<div className="panel"><h2>Customer records</h2>
        {s.profiles.map(p=><div key={p.alias} className="fact"><b>{p.alias}</b><button onClick={()=>setCustomer(p.alias)}>Purchase history</button></div>)}</div>}
      {tab==="Marketing"&&<form className="panel" onSubmit={e=>{e.preventDefault();
        const promo=String(new FormData(e.currentTarget).get("promo")).trim();
        if(!promo)return notify("Campaign message cannot be empty.");
        change(v=>({...v,promo}));notify("Campaign updated on homepage.");}}>
        <h2>Campaign banner</h2><label>Homepage message<textarea required name="promo" defaultValue={s.promo} maxLength={140}/></label>
        <p>Active demo coupon: NOVA10 · 10% off merchandise.</p><button className="primary">Publish banner</button></form>}
    </section></div>
    {customer&&<Modal title={customer} close={()=>setCustomer("")}>
      {s.orders.filter(o=>o.alias===customer).length===0?<p>No purchases yet.</p>:
        s.orders.filter(o=>o.alias===customer).map(o=><p key={o.id}><Link to={`/order/${o.id}`}>{o.id}</Link> · {toman(o.total)}</p>)}</Modal>}
    {remove&&<Modal title="Delete product?" close={()=>setRemove(null)}><p>{remove.name} will be removed from the storefront. Previous receipts will remain.</p>
      <button className="danger" onClick={()=>{const id=remove.id;
        change(v=>({...v,products:v.products.filter(p=>p.id!==id),cart:v.cart.filter(l=>l.id!==id),
          wish:v.wish.filter(x=>x!==id),compare:v.compare.filter(x=>x!==id),recent:v.recent.filter(x=>x!==id),
          removed:[...new Set([...(v.removed??[]),id])]}));setRemove(null);}}>Confirm deletion</button></Modal>}
    {edit&&<Modal title={s.products.some(p=>p.id===edit.id)?"Edit product":"Add product"} close={()=>setEdit(null)}>
      <form onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget),str=(k:string)=>String(d.get(k)||"").trim();
        const image=str("image");if(!/^https:\/\//.test(image)&&!/^media\/[\w.-]+$/.test(image))return notify("Use an HTTPS image URL or an existing media filename.");
        const variants=[...new Set(str("variants").split(",").map(x=>x.trim()).filter(Boolean))];
        if(!variants.length||!str("name")||!str("category")||!str("brand")||!str("description"))
          return notify("Name, brand, collection, description and options are required.");
        const priceValue=Number(str("price")),wasValue=Number(str("was")),stockValue=Number(str("stock"));
        if(!Number.isFinite(priceValue)||priceValue<=0)return notify("Price must be greater than zero.");
        if(!Number.isFinite(wasValue)||wasValue<0||(wasValue>0&&wasValue<=priceValue))
          return notify("Previous price must be empty/zero or higher than the price.");
        if(!Number.isInteger(stockValue)||stockValue<0)return notify("Stock must be a whole number, zero or more.");
        if(s.products.some(p=>p.id!==edit.id&&p.name.trim().toLowerCase()===str("name").toLowerCase()))
          return notify("Another product already uses this name.");
        const product:Product={...edit,name:str("name"),brand:str("brand"),category:str("category"),description:str("description"),
          price:Math.round(Number(str("price"))),was:Math.round(Number(str("was"))),stock:Number(str("stock")),
          images:[image,...edit.images.slice(1)],variants};
        const reserved=s.cart.filter(l=>l.id===edit.id).reduce((a,l)=>a+l.qty,0);
        if(product.stock<reserved)return notify("Stock cannot be lower than units currently in the bag.");
        if(s.cart.some(l=>l.id===edit.id&&!variants.includes(l.variant)))return notify("An option in the bag cannot be removed.");
        change(v=>({...v,products:v.products.some(p=>p.id===product.id)?v.products.map(p=>p.id===product.id?product:p):[product,...v.products]}));
        setEdit(null);notify("Product saved.");}}>
        <div className="two">{[
          ["name","Product name",edit.name],["brand","Brand",edit.brand],["category","Collection",edit.category],
          ["variants","Options, comma separated",edit.variants.join(", ")],["image","Image URL or local path",edit.images[0]]
        ].map(([k,l,v])=><label key={k}>{l}<input name={k} required defaultValue={v}/></label>)}
        {[["price","Price (Toman)",edit.price],["was","Previous price (Toman)",edit.was],["stock","Stock",edit.stock]].map(([k,l,v])=>
          <label key={k}>{l}<input type="number" name={String(k)} min="0" step={k==="stock"?"1":"1000"} required defaultValue={v}/></label>)}</div>
        <label>Description<textarea name="description" required defaultValue={edit.description}/></label>
        <button className="primary">Save product</button></form></Modal>}
  </>;
}
