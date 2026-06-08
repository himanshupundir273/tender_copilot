(async ()=>{
  const url = 'http://localhost:3000/api/upload-parse-local';
  const pdfUrl = 'https://arxiv.org/pdf/quant-ph/0410100.pdf';
  try{
    console.log('POST', url, 'pdfUrl=', pdfUrl);
    const res = await fetch(url, {method:'POST',headers:{'content-type':'application/json'}, body: JSON.stringify({pdfUrl, meta:{source:'e2e'}})});
    const json = await res.json();
    console.log('STATUS', res.status);
    console.log('RESPONSE keys:', Object.keys(json));
    if (json.tender) console.log('Tender id:', json.tender.id, 'parsed_requirements keys:', Object.keys(json.tender.parsed_requirements||{}));
    if (json.analysis) console.log('Analysis bidReadinessScore:', json.analysis.bidReadinessScore);
    process.exit(0);
  }catch(e){
    console.error(e);
    process.exit(2);
  }
})();
