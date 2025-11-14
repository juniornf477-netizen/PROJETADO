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

    // Conexão REAL com API SMM do provedor para obter serviços
    const realServices = await getRealSMMServices(urlObj.toString(), apiKey.trim())

    return NextResponse.json({
      success: true,
      services: realServices,
      provider: extractProviderName(urlObj.toString()),
      timestamp: new Date().toISOString(),
      requestId: generateRequestId(),
      realData: true
    })

  } catch (error) {
    console.error('Erro na API de Serviços SMM:', error)
    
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

async function getRealSMMServices(apiUrl: string, apiKey: string): Promise<any[]> {
  // Tentar diferentes formatos de API SMM v2 para obter serviços
  
  // Formato 1: SMM v2 - GET com /v2/services endpoint
  try {
    const response1 = await fetch(`${apiUrl.replace(/\/$/, '')}/v2/services`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      timeout: 15000
    })

    if (response1.ok) {
      const data = await response1.json()
      return parseServicesResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-1 services falhou:', error)
  }

  // Formato 2: SMM v2 - POST com /api/v2/services
  try {
    const response2 = await fetch(`${apiUrl.replace(/\/$/, '')}/api/v2/services`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({}),
      timeout: 15000
    })

    if (response2.ok) {
      const data = await response2.json()
      return parseServicesResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-2 services falhou:', error)
  }

  // Formato 3: SMM v2 - POST com action=services (formato clássico)
  try {
    const formData = new FormData()
    formData.append('key', apiKey)
    formData.append('action', 'services')

    const response3 = await fetch(apiUrl, {
      method: 'POST',
      body: formData,
      headers: {
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      timeout: 15000
    })

    if (response3.ok) {
      const data = await response3.json()
      return parseServicesResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-3 services falhou:', error)
  }

  // Formato 4: SMM v2 - GET com parâmetros (formato mais comum)
  try {
    const response4 = await fetch(`${apiUrl}?action=services&key=${apiKey}`, {
      method: 'GET',
      headers: {
        'User-Agent': 'SMM-Dashboard-v2/1.0',
        'Accept': 'application/json, text/plain, */*'
      },
      timeout: 15000
    })

    if (response4.ok) {
      const data = await response4.json()
      return parseServicesResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-4 services falhou:', error)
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
        action: 'services'
      }),
      timeout: 15000
    })

    if (response5.ok) {
      const data = await response5.json()
      return parseServicesResponse(data)
    }
  } catch (error) {
    console.log('Tentativa v2-5 services falhou:', error)
  }

  throw new Error('Não foi possível obter serviços da API v2. Verifique se a URL e a chave estão corretas.')
}

function parseServicesResponse(data: any): any[] {
  // Tentar diferentes formatos de resposta de serviços (SMM v2)
  
  // Formato v2: Array direto de serviços
  if (Array.isArray(data)) {
    return data.map(service => normalizeService(service))
  }

  // Formato v2: { services: [...] }
  if (data.services && Array.isArray(data.services)) {
    return data.services.map(service => normalizeService(service))
  }

  // Formato v2: { data: { services: [...] } }
  if (data.data && data.data.services && Array.isArray(data.data.services)) {
    return data.data.services.map(service => normalizeService(service))
  }

  // Formato v2: { result: { services: [...] } }
  if (data.result && data.result.services && Array.isArray(data.result.services)) {
    return data.result.services.map(service => normalizeService(service))
  }

  // Formato v2: { response: { services: [...] } }
  if (data.response && data.response.services && Array.isArray(data.response.services)) {
    return data.response.services.map(service => normalizeService(service))
  }

  // Formato v2: { payload: { services: [...] } }
  if (data.payload && data.payload.services && Array.isArray(data.payload.services)) {
    return data.payload.services.map(service => normalizeService(service))
  }

  // Formato v2: { items: [...] }
  if (data.items && Array.isArray(data.items)) {
    return data.items.map(service => normalizeService(service))
  }

  // Formato v2: Object com serviços como chaves
  if (typeof data === 'object' && data !== null) {
    const services = []
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        services.push(normalizeService({ service: key, ...value }))
      }
    }
    if (services.length > 0) {
      return services
    }
  }

  console.error('Resposta de serviços não reconhecida:', data)
  throw new Error('Formato de resposta de serviços não reconhecido. Verifique a documentação do seu provedor.')
}

function normalizeService(service: any): any {
  return {
    service: service.service || service.id || service.service_id || '',
    name: service.name || service.service_name || service.description || 'Serviço sem nome',
    category: service.category || service.type || 'General',
    rate: service.rate || service.price || service.cost || '0.00',
    min: service.min || service.minimum || service.min_quantity || 1,
    max: service.max || service.maximum || service.max_quantity || 10000,
    type: service.type || service.service_type || 'Default'
  }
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
    message: 'SMM v2 Services API - Conexão Real',
    version: '2.0.0',
    status: 'active',
    realConnection: true,
    apiVersion: 'v2',
    endpoints: {
      'POST /api/smm/services': 'Get REAL services from SMM v2 provider',
    },
    supportedFormats: [
      'GET /v2/services with Bearer token',
      'POST /api/v2/services with Bearer token',
      'POST with form data (classic)',
      'GET with action=services&key parameters',
      'POST /v2 with api_key JSON'
    ],
    supportedResponseFormats: [
      'Array of services: [{ service, name, category, rate, min, max, type }]',
      '{ services: [...] }',
      '{ data: { services: [...] } }',
      '{ result: { services: [...] } }',
      '{ response: { services: [...] } }',
      '{ payload: { services: [...] } }',
      '{ items: [...] }',
      'Object with service keys: { "service1": { name, rate, ... } }'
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
      services: 'array (REAL from v2 API)',
      provider: 'string',
      timestamp: 'string',
      requestId: 'string',
      realData: 'boolean (sempre true)',
      apiVersion: 'v2'
    }
  })
}