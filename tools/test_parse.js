(async ()=>{
  const url = 'http://localhost:3000/api/parse';
  const pdfUrl = 'https://arxiv.org/pdf/quant-ph/0410100.pdf';
  for (let i=0;i<30;i++){
    try{
      console.log('Attempt',i+1,'POST',url);
      const res = await fetch(url, {method:'POST',headers:{'content-type':'application/json'}, body: JSON.stringify({pdfUrl})});
      const text = await res.text();
      console.log('STATUS', res.status);
      console.log('BODY:\n', text.slice(0,4000));
      process.exit(0);
    }catch(e){
      console.error('Connect attempt failed:', e.message);
      await new Promise(r=>setTimeout(r,1000));
    }
  }
  console.error('All attempts failed');
  process.exit(2);
})();
