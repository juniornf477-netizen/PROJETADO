import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { apiUrl, apiKey } = body

    // Validações robustas
    if (!apiUrl || typeof apiUrl !== 'string') {
      return NextResponse.json(
        { error: 'URL da API é obrigatória e deve ser uma string válida' },
        { status: 400 }
      )
    }

    if (!apiKey || typeof apiKey !== 'string') {
      return NextResponse.json(
        { error: 'Chave da API é obrigatória e deve ser uma string válida' },
        { status: 400 }
      )
    }

    // Validação de URL mais rigorosa
    let urlObj: URL
    try {
      urlObj = new URL(apiUrl.trim())
    } catch {
      return NextResponse.json(
        { error: 'URL da API inválida. Use formato completo: http://exemplo.com/api' },
        { status: 400 }
      )
    }

    // Validar protocolo
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return NextResponse.json(
        { error: 'URL da API deve usar HTTP ou HTTPS' },
        { status: 400 }
      )
    }

    // Validar comprimento da chave
    if (apiKey.trim().length < 8) {
      return NextResponse.json(
        { error: 'Chave da API muito curta (mínimo 8 caracteres)' },
        { status: 400 }
      )
    }

    // Conexão REAL com API SMM do fornecedor
    const realBalance = await getRealSMMBalance(urlObj.toString(), apiKey.trim())

    return NextResponse.json({
      success: true,
      balance: realBalance.amount,
      currency: realBalance.currency || 'USD',
      provider: extractProviderName(urlObj.toString()),
      timestamp: new Date().toISOString(),
      requestId: generateRequestId(),
      realData: true // Indica que é dados reais
    })

  } catch (error) {
    console.error('Erro na API SMM:', error)
    
    // Tratamento específico para diferentes tipos de erro
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'JSON inválido na requisição' },
        { status: 400 }
      )
    }

    if (error instanceof Error) {
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        return NextResponse.json(
          { error: 'Chave da API inválida ou não autorizada' },
          { status: 401 }
        )
      }
      
      if (error.message.includes('404') || error.message.includes('Not Found')) {
        return NextResponse.json(
          { error: 'Endpoint da API não encontrado. Verifique a URL.' },
          { status: 404 }
        )
      }
      
      if (error.message.includes('timeout') || error.message.includes('ECONNREFUSED')) {
        return NextResponse.json(
          { error: 'Não foi possível conectar ao servidor. Verifique a URL e sua conexão.' },
          { status: 503 }
        )
      }
    }

    return NextResponse.json(
      { error: 'Erro ao conectar à API do fornecedor: ' + (error as Error).message },
      { status: 500 }
    )
  }
}

async function getRealSMMBalance(apiUrl: string, apiKey: string): Promise<{amount: number, currency: string}> {
  // Tentar diferentes formatos de API SMM v2 (mais comuns)
  
  // Formato 1: SMM v2 - GET com /v2/balance endpoint
  try {
    const response1 = await fetch(`${apiUrl.replace(/\/$/, '')}/v2/balance`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      timeout: 10000
    })

    if (response1.ok) {
      const data = await response1.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-1 falhou:', error)
  }

  // Formato 2: SMM v2 - POST com /api/v2/balance
  try {
    const response2 = await fetch(`${apiUrl.replace(/\/$/, '')}/api/v2/balance`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({}),
      timeout: 10000
    })

    if (response2.ok) {
      const data = await response2.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-2 falhou:', error)
  }

  // Formato 3: SMM v2 - POST com action=balance (formato clássico)
  try {
    const formData = new FormData()
    formData.append('key', apiKey)
    formData.append('action', 'balance')

    const response3 = await fetch(apiUrl, {
      method: 'POST',
      body: formData,
      headers: {
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      timeout: 10000
    })

    if (response3.ok) {
      const data = await response3.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-3 falhou:', error)
  }

  // Formato 4: SMM v2 - GET com parâmetros (formato mais comum)
  try {
    const response4 = await fetch(`${apiUrl}?action=balance&key=${apiKey}`, {
      method: 'GET',
      headers: {
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      timeout: 10000
    })

    if (response4.ok) {
      const data = await response4.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-4 falhou:', error)
  }

  // Formato 5: SMM v2 - POST com JSON e api_key
  try {
    const response5 = await fetch(`${apiUrl.replace(/\/$/, '')}/v2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      body: JSON.stringify({
        api_key: apiKey,
        action: 'balance'
      }),
      timeout: 10000
    })

    if (response5.ok) {
      const data = await response5.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-5 falhou:', error)
  }

  // Formato 6: SMM v2 - GET com /balance endpoint
  try {
    const response6 = await fetch(`${apiUrl.replace(/\/$/, '')}/balance`, {
      method: 'GET',
      headers: {
        'API-Key': apiKey,
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      timeout: 10000
    })

    if (response6.ok) {
      const data = await response6.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-6 falhou:', error)
  }

  // Formato 7: SMM v2 - POST com X-API-Key header
  try {
    const response7 = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      body: JSON.stringify({ action: 'balance' }),
      timeout: 10000
    })

    if (response7.ok) {
      const data = await response7.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-7 falhou:', error)
  }

  // Formato 8: SMM v2 - POST para /api endpoint
  try {
    const response8 = await fetch(`${apiUrl.replace(/\/$/, '')}/api`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      body: JSON.stringify({
        key: apiKey,
        action: 'balance'
      }),
      timeout: 10000
    })

    if (response8.ok) {
      const data = await response8.json()
      return parseBalanceResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-8 falhou:', error)
  }

  throw new Error('Não foi possível conectar à API v2. Verifique se a URL e a chave estão corretas. Seu provedor usa SMM v2?')
}

function parseBalanceResponse(data: any): {amount: number, currency: string} {
  // Tentar diferentes formatos de resposta de balance (SMM v2)
  
  // Formato v2 comum: { balance: "123.45", currency: "USD" }
  if (data.balance !== undefined) {
    return {
      amount: parseFloat(String(data.balance)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { amount: 123.45 }
  if (data.amount !== undefined) {
    return {
      amount: parseFloat(String(data.amount)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { funds: 123.45 }
  if (data.funds !== undefined) {
    return {
      amount: parseFloat(String(data.funds)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { wallet: 123.45 }
  if (data.wallet !== undefined) {
    return {
      amount: parseFloat(String(data.wallet)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { balance_usd: 123.45 }
  if (data.balance_usd !== undefined) {
    return {
      amount: parseFloat(String(data.balance_usd)),
      currency: 'USD'
    }
  }

  // Formato v2: { user_balance: 123.45 }
  if (data.user_balance !== undefined) {
    return {
      amount: parseFloat(String(data.user_balance)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { account_balance: 123.45 }
  if (data.account_balance !== undefined) {
    return {
      amount: parseFloat(String(data.account_balance)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { credit: 123.45 }
  if (data.credit !== undefined) {
    return {
      amount: parseFloat(String(data.credit)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { balance: "123.45", status: "success" }
  if (data.status === 'success' && data.balance !== undefined) {
    return {
      amount: parseFloat(String(data.balance)),
      currency: data.currency || 'USD'
    }
  }

  // Formato v2: { data: { balance: 123.45, currency: "USD" } }
  if (data.data && data.data.balance !== undefined) {
    return {
      amount: parseFloat(String(data.data.balance)),
      currency: data.data.currency || 'USD'
    }
  }

  // Formato v2: { result: { balance: 123.45 } }
  if (data.result && data.result.balance !== undefined) {
    return {
      amount: parseFloat(String(data.result.balance)),
      currency: data.result.currency || 'USD'
    }
  }

  // Formato v2: { response: { balance: 123.45 } }
  if (data.response && data.response.balance !== undefined) {
    return {
      amount: parseFloat(String(data.response.balance)),
      currency: data.response.currency || 'USD'
    }
  }

  // Formato v2: { payload: { balance: 123.45 } }
  if (data.payload && data.payload.balance !== undefined) {
    return {
      amount: parseFloat(String(data.payload.balance)),
      currency: data.payload.currency || 'USD'
    }
  }

  // Formato v2: Resposta aninhada profunda
  if (data.data && data.data.user && data.data.user.balance !== undefined) {
    return {
      amount: parseFloat(String(data.data.user.balance)),
      currency: data.data.user.currency || 'USD'
    }
  }

  // Formato v2: Array com balance
  if (Array.isArray(data) && data.length > 0 && data[0].balance !== undefined) {
    return {
      amount: parseFloat(String(data[0].balance)),
      currency: data[0].currency || 'USD'
    }
  }

  // Formato v2: String numérica direta (algumas APIs retornam só o número)
  if (typeof data === 'string' && !isNaN(parseFloat(data))) {
    return {
      amount: parseFloat(data),
      currency: 'USD'
    }
  }

  // Formato v2: Número direto
  if (typeof data === 'number' && data > 0) {
    return {
      amount: data,
      currency: 'USD'
    }
  }

  console.error('Resposta da API v2 não reconhecida:', data)
  throw new Error('Formato de resposta da API v2 não reconhecido. Verifique a documentação do seu provedor.')
}

function extractProviderName(apiUrl: string): string {
  try {
    const url = new URL(apiUrl)
    const hostname = url.hostname
    const parts = hostname.replace('www.', '').split('.')
    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
  } catch {
    return 'SMM Provider'
  }
}

function generateRequestId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// Método GET para informações sobre a API
export async function GET() {
  return NextResponse.json({
    message: 'SMM v2 Balance API - Conexão Real',
    version: '2.0.0',
    status: 'active',
    realConnection: true,
    apiVersion: 'v2',
    endpoints: {
      'POST /api/smm/balance': 'Get REAL balance from SMM v2 provider',
    },
    supportedFormats: [
      'GET /v2/balance with Bearer token',
      'POST /api/v2/balance with Bearer token',
      'POST with form data (classic)',
      'GET with action=balance&key parameters',
      'POST /v2 with api_key JSON',
      'GET /balance with API-Key header',
      'POST with X-API-Key header',
      'POST /api with JSON body'
    ],
    supportedResponseFormats: [
      '{ balance: "123.45", currency: "USD" }',
      '{ amount: 123.45 }',
      '{ funds: 123.45 }',
      '{ wallet: 123.45 }',
      '{ user_balance: 123.45 }',
      '{ account_balance: 123.45 }',
      '{ credit: 123.45 }',
      '{ data: { balance: 123.45 } }',
      '{ result: { balance: 123.45 } }',
      '{ response: { balance: 123.45 } }',
      'Direct number: 123.45',
      'String number: "123.45"',
      'Array format: [{ balance: 123.45 }]'
    ],
    parameters: {
      apiUrl: {
        type: 'string',
        required: true,
        description: 'URL completa da API v2 do provedor SMM (ex: https://provider.com/api/v2)'
      },
      apiKey: {
        type: 'string',
        required: true,
        minLength: 8,
        description: 'Chave de API real fornecida pelo seu provedor SMM v2'
      }
    },
    response: {
      success: 'boolean',
      balance: 'number (REAL from v2 API)',
      currency: 'string',
      provider: 'string',
      timestamp: 'string',
      requestId: 'string',
      realData: 'boolean (sempre true)',
      apiVersion: 'v2'
    }
  })
}