// Rules: plain data per game family (香港, 跑馬仔, 台灣, 日本) that fully decides every payout and house-rule choice (D-027); no logic here except validation.
                                                                                                         

                          
               
                                                                                      
                 
                                            
               
                                        
                   
                                                                   
                 
                                            
              
                                                                     
                         
                                                                                               
                           
                                                                                                        
                          
                                                                                        
                       
                                                                  
                     
                                            
                           
                                                                                                                 
                        
 

                          
               
                 
                  
               
                     
                 
                                                            
              
                                                    
                    
                                                                  
                    
                                                                             
                      
                                                       
                        
                           
                                                                                                                 
                        
                                                               
                
                                                      
                   
 

/** 跑馬仔: flat wins in units, 獎馬 and 槓 payments. */
                          
               
                 
                     
               
                                    
                   
                                  
                     
                    
                           
                         
                             
                                                   
                        
                                                                                             
                    
                                                                                           
                            
                        
 

                              
                   
                 
                 
                      
                       
                                                                     
                
                                                                          
                      
                                   
                      
                                                           
                      
                
                   
                                                                   
                     
                                                                               
                           
                                               
               
 

                                                              
                                     

const MAX_CENTS = 1e9;
const isInt = (n         )              => typeof n === 'number' && Number.isInteger(n);

const intIn = (n         , lo        , hi        )          => isInt(n) && n >= lo && n <= hi;

function twProblems(r         )           {
  const p           = [];
  if (!intIn(r.base, 0, MAX_CENTS)) p.push('base must be 0 or more cents');
  if (!intIn(r.perTai, 0, MAX_CENTS)) p.push('perTai must be 0 or more cents');
  if (!intIn(r.cap, 1, 100)) p.push('cap must be 1 to 100 台');
  if (!intIn(r.dealerTai, 0, 20)) p.push('dealerTai must be 0 to 20');
  if (!intIn(r.streakTai, 0, 20)) p.push('streakTai must be 0 to 20');
  if (!intIn(r.selfDrawTai, 0, 20)) p.push('selfDrawTai must be 0 to 20');
  if (!intIn(r.falseWinCents, 0, MAX_CENTS)) p.push('falseWinCents must be 0 or more');
  if (typeof r.drawKeepsDealer !== 'boolean') p.push('drawKeepsDealer must be true or false');
  if (typeof r.pull !== 'boolean') p.push('pull must be true or false');
  if (!intIn(r.maxPulls, 0, 20)) p.push('maxPulls must be 0 to 20');
  return p;
}

function pmProblems(r         )           {
  const p           = [];
  if (!intIn(r.unit, 1, 1e7)) p.push('unit must be a whole number of cents');
  for (const k of ['winUnits', 'horseUnits', 'exposedKongUnits', 'addedKongUnits', 'concealedKongUnits', 'falseWinUnits']         ) if (!intIn(r[k], 0, 1000)) p.push(`${k} must be 0 to 1000`);
  if (r.drawKeepsDealer !== undefined && typeof r.drawKeepsDealer !== 'boolean') p.push('drawKeepsDealer must be true or false');
  if (r.robOnly !== undefined && typeof r.robOnly !== 'boolean') p.push('robOnly must be true or false');
  if (!intIn(r.maxHorses, 0, 30)) p.push('maxHorses must be 0 to 30');
  return p;
}

function riichiProblems(r             )           {
  const p           = [];
  if (r.players !== 3 && r.players !== 4) return ['players must be 3 or 4'];
  const hundreds = (n         , hi        )          => intIn(n, 0, hi) && (n          ) % 100 === 0;
  if (!hundreds(r.startPoints, 1e6)) p.push('startPoints must be in hundreds');
  if (!hundreds(r.returnPoints, 1e6) || r.returnPoints < r.startPoints) p.push('returnPoints must be in hundreds and not below startPoints');
  if (!Array.isArray(r.uma) || r.uma.length !== r.players || !r.uma.every((u) => isInt(u) && Math.abs(u) <= 1e6 && u % 100 === 0) || r.uma.reduce((a, b) => a + b, 0) !== 0) p.push('uma must have one value per player and add up to 0');
  if (!hundreds(r.honbaPoints, 10000)) p.push('honbaPoints must be in hundreds');
  if (!hundreds(r.stickPoints, 10000)) p.push('stickPoints must be in hundreds');
  // Every split of the noten payment (1:3, 2:2, 3:1 or 1:2) must stay whole.
  if (!hundreds(r.notenPoints, 60000) || r.notenPoints % (r.players === 4 ? 600 : 200) !== 0) p.push('notenPoints cannot be split evenly');
  for (const k of ['kiriage', 'tsumoLoss', 'honbaAllWinners']         ) if (typeof r[k] !== 'boolean') p.push(`${k} must be true or false`);
  if (!intIn(r.rate, 0, MAX_CENTS)) p.push('rate must be 0 or more cents');
  return p;
}

/** Human-checkable problems with a Rules value, even one loaded from storage; an empty list means it can be used. Setup and mid-game rule edits call it before saving. */
export function rulesProblems(r       )           {
  const p           = [];
  if (r === null || typeof r !== 'object') return ['rules must be an object'];
  const jp = (r                              ).jackpotCents;
  if (jp !== undefined && (r.family === 'riichi' || !intIn(jp, 0, 1e8))) return ['jackpotCents must be 0 or more cents (not for riichi)'];
  if (r.family === 'tw') return twProblems(r);
  if (r.family === 'pm') return pmProblems(r);
  if (r.family === 'riichi') return riichiProblems(r);
  if (r.family !== 'hk') return ['unknown rule family'];
  if (!isInt(r.unit) || r.unit < 1) p.push('unit must be a whole number of cents, at least 1');
  const ladderOk = Array.isArray(r.ladder) && r.ladder.length > 0 && r.ladder.every((u) => isInt(u) && u >= 0);
  if (!ladderOk) p.push('ladder must be whole numbers, 0 or more');
  else if (r.ladder.some((u, i) => i > 0 && u < r.ladder[i - 1] )) p.push('ladder must not go down as 番 goes up');
  else if (isInt(r.unit) && r.unit * Math.max(...r.ladder) * 3 > Number.MAX_SAFE_INTEGER) p.push('amounts are too large');
  const size = ladderOk ? r.ladder.length : 0;
  if (!isInt(r.cap) || r.cap < 0 || r.cap >= size) p.push('cap must be a 番 inside the ladder');
  if (!isInt(r.minFan) || r.minFan < 0 || r.minFan > r.cap) p.push('minFan must be 0 up to the cap');
  if (!isInt(r.dealerBonusFan) || r.dealerBonusFan < 0) p.push('dealerBonusFan must be 0 or more');
  if (r.discard !== 'full' && r.discard !== 'half') p.push('discard must be full or half');
  if (!isInt(r.selfDrawPercent) || r.selfDrawPercent < 0 || r.selfDrawPercent > 100) p.push('selfDrawPercent must be 0 to 100');
  if (typeof r.baoSelfDraw !== 'boolean') p.push('baoSelfDraw must be true or false');
  if (typeof r.drawKeepsDealer !== 'boolean') p.push('drawKeepsDealer must be true or false');
  const f = r.falseWin                        ;
  if (!f || typeof f !== 'object') p.push('falseWin is missing');
  else if (f.kind === 'fan') { if (!isInt(f.fan) || f.fan < 0 || f.fan >= size) p.push('falseWin fan must be inside the ladder'); }
  else if (f.kind === 'cents') { if (!isInt(f.cents) || f.cents < 0) p.push('falseWin cents must be 0 or more'); }
  else if (f.kind !== 'cap') p.push('falseWin kind must be cap, fan or cents');
  return p;
}
