'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, DollarSign, Link, CheckCircle, AlertCircle, Plus, Trash2, Edit2, Save, X, Server, Currency, Package, Grid3x3, Tag, Instagram, Youtube, Facebook, Twitter, MessageCircle, Headphones, Radio, Gamepad2, Globe, Search, Share2, Star, Zap, Eye, ThumbsUp, Users2, Bookmark, ShoppingBag, CreditCard, Smartphone, Monitor, Tv, Music, Play, Video, BarChart, TrendingUp, Users, MessageSquare, Heart, Wallet, Settings, Key } from 'lucide-react'

interface Provider {
  id: string
  name: string
  emoji: string
  apiUrl: string
  apiKey: string
  balance: number | null
  isConnected: boolean
  lastUpdated: string | null
}

interface Service {
  id: string
  category: string
  service: string
  name: string
  rate: string
  min: number
  max: number
  type: string
  providerId: string
}

interface Category {
  name: string
  emoji: string
  services: Service[]
  icon: React.ComponentType<any>
}

interface MercadoPagoCredentials {
  accessToken: string
  publicKey: string
  isProduction: boolean
}

interface PaghiperCredentials {
  apiKey: string
  token: string
  isProduction: boolean
}

export default function Home() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null)
  const [isAddingProvider, setIsAddingProvider] = useState(false)
  const [editingProvider, setEditingProvider] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingServices, setIsLoadingServices] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeTab, setActiveTab] = useState<'providers' | 'services' | 'payments'>('providers')
  const [services, setServices] = useState<Service[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  
  // Mercado Pago states
  const [mpCredentials, setMpCredentials] = useState<MercadoPagoCredentials>({
    accessToken: '',
    publicKey: '',
    isProduction: false
  })
  const [isTestingMp, setIsTestingMp] = useState(false)
  const [mpConnected, setMpConnected] = useState(false)

  // Paghiper states
  const [paghiperCredentials, setPaghiperCredentials] = useState<PaghiperCredentials>({
    apiKey: '',
    token: '',
    isProduction: false
  })
  const [isTestingPaghiper, setIsTestingPaghiper] = useState(false)
  const [paghiperConnected, setPaghiperConnected] = useState(false)

  // Form state for new/editing provider
  const [formData, setFormData] = useState({
    name: '',
    emoji: '🌐',
    apiUrl: '',
    apiKey: ''
  })

  // Load data from localStorage on mount
  useEffect(() => {
    // Load providers
    const savedProviders = localStorage.getItem('smm-providers')
    if (savedProviders) {
      try {
        const parsed = JSON.parse(savedProviders)
        setProviders(parsed)
        if (parsed.length > 0 && !selectedProvider) {
          setSelectedProvider(parsed[0].id)
        }
      } catch (err) {
        console.error('Error loading providers:', err)
      }
    }

    // Load Mercado Pago credentials
    const savedMpCredentials = localStorage.getItem('mp-credentials')
    if (savedMpCredentials) {
      try {
        const parsed = JSON.parse(savedMpCredentials)
        setMpCredentials(parsed)
        setMpConnected(!!parsed.accessToken && !!parsed.publicKey)
      } catch (err) {
        console.error('Error loading MP credentials:', err)
      }
    }

    // Load Paghiper credentials
    const savedPaghiperCredentials = localStorage.getItem('paghiper-credentials')
    if (savedPaghiperCredentials) {
      try {
        const parsed = JSON.parse(savedPaghiperCredentials)
        setPaghiperCredentials(parsed)
        setPaghiperConnected(!!parsed.apiKey && !!parsed.token)
      } catch (err) {
        console.error('Error loading Paghiper credentials:', err)
      }
    }
  }, [])

  // Save providers to localStorage
  const saveProviders = (updatedProviders: Provider[]) => {
    localStorage.setItem('smm-providers', JSON.stringify(updatedProviders))
    setProviders(updatedProviders)
  }

  // Save Mercado Pago credentials
  const saveMpCredentials = (credentials: MercadoPagoCredentials) => {
    localStorage.setItem('mp-credentials', JSON.stringify(credentials))
    setMpCredentials(credentials)
    setMpConnected(!!credentials.accessToken && !!credentials.publicKey)
  }

  // Save Paghiper credentials
  const savePaghiperCredentials = (credentials: PaghiperCredentials) => {
    localStorage.setItem('paghiper-credentials', JSON.stringify(credentials))
    setPaghiperCredentials(credentials)
    setPaghiperConnected(!!credentials.apiKey && !!credentials.token)
  }

  const validateUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url)
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:'
    } catch {
      return false
    }
  }

  const validateApiKey = (key: string): boolean => {
    return key.length >= 8
  }

  const handleAddProvider = () => {
    if (!formData.name.trim()) {
      setError('Por favor, insira um nome para o provedor')
      return
    }

    if (!validateUrl(formData.apiUrl)) {
      setError('URL da API inválida. Use http:// ou https://')
      return
    }

    if (!validateApiKey(formData.apiKey)) {
      setError('A chave da API deve ter pelo menos 8 caracteres')
      return
    }

    const newProvider: Provider = {
      id: Date.now().toString(),
      name: formData.name.trim(),
      emoji: formData.emoji,
      apiUrl: formData.apiUrl.trim(),
      apiKey: formData.apiKey.trim(),
      balance: null,
      isConnected: false,
      lastUpdated: null
    }

    const updatedProviders = [...providers, newProvider]
    saveProviders(updatedProviders)
    setSelectedProvider(newProvider.id)
    setIsAddingProvider(false)
    setFormData({ name: '', emoji: '🌐', apiUrl: '', apiKey: '' })
    setSuccess('Provedor adicionado com sucesso!')
    setTimeout(() => setSuccess(''), 3000)
  }

  const handleConnect = async (providerId: string) => {
    const provider = providers.find(p => p.id === providerId)
    if (!provider) return

    setError('')
    setSuccess('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/smm/balance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          apiUrl: provider.apiUrl,
          apiKey: provider.apiKey
        })
      })

      const data = await response.json()

      if (response.ok) {
        const updatedProviders = providers.map(p => 
          p.id === providerId 
            ? {
                ...p,
                balance: data.balance,
                isConnected: true,
                lastUpdated: new Date().toISOString()
              }
            : p
        )
        saveProviders(updatedProviders)
        setSuccess(`Conectado com sucesso à ${provider.name}! Saldo REAL obtido.`)
      } else {
        setError(data.error || 'Erro ao conectar à API')
        const updatedProviders = providers.map(p => 
          p.id === providerId 
            ? { ...p, isConnected: false, balance: null }
            : p
        )
        saveProviders(updatedProviders)
      }
    } catch (err) {
      setError('Erro de conexão. Verifique sua URL e chave da API ou tente novamente.')
      const updatedProviders = providers.map(p => 
        p.id === providerId 
          ? { ...p, isConnected: false, balance: null }
          : p
      )
      saveProviders(updatedProviders)
    } finally {
      setIsLoading(false)
    }
  }

  // Test Mercado Pago connection
  const testMercadoPago = async () => {
    if (!mpCredentials.accessToken || !mpCredentials.publicKey) {
      setError('Preencha o Access Token e Public Key do Mercado Pago')
      return
    }

    setIsTestingMp(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/payments/mercadopago/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mpCredentials)
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess('Mercado Pago conectado com sucesso! Credenciais válidas.')
        saveMpCredentials({ ...mpCredentials, isProduction: true })
      } else {
        setError(data.error || 'Erro ao conectar com Mercado Pago')
      }
    } catch (err) {
      setError('Erro ao testar conexão com Mercado Pago. Verifique as credenciais.')
    } finally {
      setIsTestingMp(false)
    }
  }

  // Test Paghiper connection
  const testPaghiper = async () => {
    if (!paghiperCredentials.apiKey || !paghiperCredentials.token) {
      setError('Preencha a API Key e Token do Paghiper')
      return
    }

    setIsTestingPaghiper(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/payments/paghiper/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paghiperCredentials)
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess('Paghiper conectado com sucesso! Credenciais válidas.')
        savePaghiperCredentials({ ...paghiperCredentials, isProduction: true })
      } else {
        setError(data.error || 'Erro ao conectar com Paghiper')
      }
    } catch (err) {
      setError('Erro ao testar conexão com Paghiper. Verifique as credenciais.')
    } finally {
      setIsTestingPaghiper(false)
    }
  }

  // Load services for selected provider
  const loadServices = async (providerId: string) => {
    const provider = providers.find(p => p.id === providerId)
    if (!provider || !provider.isConnected) {
      setError('Conecte-se ao provedor primeiro para carregar os serviços')
      return
    }

    setIsLoadingServices(true)
    setError('')

    try {
      const response = await fetch('/api/smm/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          apiUrl: provider.apiUrl,
          apiKey: provider.apiKey
        })
      })

      const data = await response.json()

      if (response.ok) {
        setServices(data.services || [])
        setSuccess(`Carregados ${data.services?.length || 0} serviços de ${provider.name}`)
      } else {
        setError(data.error || 'Erro ao carregar serviços')
        setServices([])
      }
    } catch (err) {
      setError('Erro ao carregar serviços. Verifique sua conexão.')
      setServices([])
    } finally {
      setIsLoadingServices(false)
    }
  }

  // Get unique categories from services
  const getCategories = (): Category[] => {
    const categoryMap = new Map<string, Service[]>()
    
    services.forEach(service => {
      if (!categoryMap.has(service.category)) {
        categoryMap.set(service.category, [])
      }
      categoryMap.get(service.category)?.push(service)
    })

    // Ícones específicos para cada categoria
    const categoryIcons: { [key: string]: { icon: React.ComponentType<any>, emoji: string } } = {
      'Instagram': { icon: Instagram, emoji: '📷' },
      'TikTok': { icon: Music, emoji: '🎵' },
      'YouTube': { icon: Youtube, emoji: '📺' },
      'Facebook': { icon: Facebook, emoji: '📘' },
      'Twitter': { icon: Twitter, emoji: '🐦' },
      'Telegram': { icon: MessageCircle, emoji: '✈️' },
      'WhatsApp': { icon: MessageSquare, emoji: '💬' },
      'Spotify': { icon: Headphones, emoji: '🎧' },
      'SoundCloud': { icon: Radio, emoji: '🔊' },
      'Twitch': { icon: Gamepad2, emoji: '🎮' },
      'LinkedIn': { icon: Users2, emoji: '💼' },
      'Pinterest': { icon: Bookmark, emoji: '📌' },
      'Reddit': { icon: MessageSquare, emoji: '🤖' },
      'Website Traffic': { icon: Globe, emoji: '🌐' },
      'SEO': { icon: Search, emoji: '🔍' },
      'General': { icon: Package, emoji: '📦' },
      'Views': { icon: Eye, emoji: '👁' },
      'Likes': { icon: ThumbsUp, emoji: '👍' },
      'Followers': { icon: Users, emoji: '👥' },
      'Comments': { icon: MessageSquare, emoji: '💬' },
      'Shares': { icon: Share2, emoji: '🔄' },
      'Marketing': { icon: TrendingUp, emoji: '📈' },
      'Social Media': { icon: Users, emoji: '👥' },
      'Streaming': { icon: Play, emoji: '▶️' },
      'Video': { icon: Video, emoji: '🎬' },
      'Music': { icon: Music, emoji: '🎵' },
      'Analytics': { icon: BarChart, emoji: '📊' },
      'E-commerce': { icon: ShoppingBag, emoji: '🛒' },
      'Finance': { icon: CreditCard, emoji: '💳' },
      'Technology': { icon: Smartphone, emoji: '📱' },
      'Entertainment': { icon: Tv, emoji: '📺' }
    }

    const categories: Category[] = Array.from(categoryMap.entries()).map(([category, services]) => {
      const categoryData = categoryIcons[category] || { icon: Package, emoji: '📦' }
      return {
        name: category,
        emoji: categoryData.emoji,
        services,
        icon: categoryData.icon
      }
    })

    return categories.sort((a, b) => a.name.localeCompare(b.name))
  }

  const categories = getCategories()
  const selectedProviderData = providers.find(p => p.id === selectedProvider)

  // Load services when switching to services tab
  useEffect(() => {
    if (activeTab === 'services' && selectedProvider && selectedProviderData && selectedProviderData.isConnected) {
      loadServices(selectedProvider)
    }
  }, [activeTab, selectedProvider])

  const startEditProvider = (provider: Provider) => {
    setEditingProvider(provider.id)
    setFormData({
      name: provider.name,
      emoji: provider.emoji,
      apiUrl: provider.apiUrl,
      apiKey: provider.apiKey
    })
  }

  const cancelEdit = () => {
    setEditingProvider(null)
    setIsAddingProvider(false)
    setFormData({ name: '', emoji: '🌐', apiUrl: '', apiKey: '' })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center py-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Painel SMM v2 Multi-Provedores</h1>
          <p className="text-slate-600">Gerencie múltiplos provedores SMM, monitore saldos e processe pagamentos</p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 p-1 bg-slate-100 rounded-lg w-fit mx-auto">
          <button
            onClick={() => setActiveTab('providers')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'providers' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Server className="h-4 w-4" />
            Provedores
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'services' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="h-4 w-4" />
            Serviços
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'payments' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="h-4 w-4" />
            Pagamentos
          </button>
        </div>

        {/* Providers Tab */}
        {activeTab === 'providers' && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="h-5 w-5" />
                  Meus Provedores
                </div>
                <Button 
                  onClick={() => setIsAddingProvider(true)}
                  size="sm"
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar Provedor
                </Button>
              </CardTitle>
              <CardDescription>
                Adicione e gerencie múltiplos provedores SMM v2 com saldos em Real Brasileiro
              </CardDescription>
            </CardHeader>
            <CardContent>
              {providers.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Server className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum provedor configurado ainda</p>
                  <p className="text-sm">Clique em "Adicionar Provedor" para começar</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {providers.map((provider) => (
                    <div 
                      key={provider.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedProvider === provider.id 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                      onClick={() => setSelectedProvider(provider.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{provider.emoji}</span>
                          <div>
                            <h3 className="font-semibold text-slate-900">{provider.name}</h3>
                            <div className="flex items-center gap-4 mt-1">
                              <div className="flex items-center gap-1">
                                <div className={`w-2 h-2 rounded-full ${
                                  provider.isConnected ? 'bg-green-500' : 'bg-red-500'
                                }`} />
                                <span className="text-xs text-slate-600">
                                  {provider.isConnected ? 'Conectado' : 'Desconectado'}
                                </span>
                              </div>
                              {provider.balance !== null && (
                                <span className="text-xs font-medium text-green-600">
                                  R$ {provider.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleConnect(provider.id)
                            }}
                            disabled={isLoading}
                            className="gap-1"
                          >
                            {isLoading ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Link className="h-3 w-3" />
                            )}
                            {provider.isConnected ? 'Atualizar' : 'Conectar'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Add Provider Form */}
        {isAddingProvider && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Adicionar Novo Provedor
              </CardTitle>
              <CardDescription>
                Configure um novo provedor SMM v2 para monitorar seu saldo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Nome do Provedor</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex: Wassha, SMMPanel, etc."
                  />
                </div>
                <div>
                  <Label htmlFor="emoji">Emoji</Label>
                  <Input
                    id="emoji"
                    value={formData.emoji}
                    onChange={(e) => setFormData({ ...formData, emoji: e.target.value })}
                    placeholder="🌐"
                    maxLength={2}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="apiUrl">URL da API</Label>
                <Input
                  id="apiUrl"
                  value={formData.apiUrl}
                  onChange={(e) => setFormData({ ...formData, apiUrl: e.target.value })}
                  placeholder="https://exemplo.com/api/v2"
                />
              </div>
              <div>
                <Label htmlFor="apiKey">Chave da API</Label>
                <Input
                  id="apiKey"
                  type="password"
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  placeholder="Sua chave da API SMM v2"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleAddProvider} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Adicionar Provedor
                </Button>
                <Button variant="outline" onClick={cancelEdit}>
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Services Tab */}
        {activeTab === 'services' && (
          <>
            {/* Success message at the top */}
            {success && success.includes('Carregados') && (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Serviços Disponíveis
                </CardTitle>
                <CardDescription>
                  {selectedProviderData 
                    ? `Explorando serviços de ${selectedProviderData.name}`
                    : 'Selecione um provedor para visualizar os serviços'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!selectedProvider ? (
                  <div className="text-center py-8 text-slate-500">
                    <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Selecione um provedor na aba "Provedores" para ver os serviços</p>
                  </div>
                ) : !selectedProviderData?.isConnected ? (
                  <div className="text-center py-8 text-slate-500">
                    <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Conecte-se ao provedor primeiro para carregar os serviços</p>
                    <Button 
                      onClick={() => handleConnect(selectedProvider)}
                      className="mt-4 gap-2"
                    >
                      <Link className="h-4 w-4" />
                      Conectar Agora
                    </Button>
                  </div>
                ) : (
                  <>
                    {isLoadingServices ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                        <span className="ml-2 text-slate-600">Carregando serviços...</span>
                      </div>
                    ) : categories.length === 0 ? (
                      <div className="text-center py-8 text-slate-500">
                        <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>Nenhum serviço encontrado</p>
                        <p className="text-sm">Tente atualizar a conexão com o provedor</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Categories as expandable list */}
                        <div>
                          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <Grid3x3 className="h-5 w-5" />
                            Categorias
                          </h3>
                          <div className="space-y-3">
                            {categories.map((category) => {
                              const IconComponent = category.icon
                              const isExpanded = selectedCategory === category.name
                              
                              return (
                                <div key={category.name} className="border border-slate-200 rounded-lg overflow-hidden">
                                  {/* Category Header - Clickable */}
                                  <div
                                    onClick={() => setSelectedCategory(isExpanded ? 'all' : category.name)}
                                    className="p-4 bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors"
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-2">
                                          <IconComponent className="h-5 w-5 text-blue-600" />
                                          <span className="text-xl">{category.emoji}</span>
                                        </div>
                                        <div>
                                          <h4 className="font-medium text-slate-900">{category.name}</h4>
                                          <p className="text-sm text-slate-600">
                                            {category.services.length} serviços disponíveis
                                          </p>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Badge variant="secondary">
                                          {category.services.length}
                                        </Badge>
                                        <div className={`transform transition-transform ${
                                          isExpanded ? 'rotate-180' : ''
                                        }`}>
                                          <Tag className="h-4 w-4 text-slate-600" />
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Services Tab - Only show when category is expanded */}
                                  {isExpanded && (
                                    <div className="border-t border-slate-200">
                                      {/* Services Tab Header */}
                                      <div className="px-4 py-3 bg-blue-50 border-b border-blue-100">
                                        <div className="flex items-center gap-2">
                                          <Package className="h-4 w-4 text-blue-600" />
                                          <h5 className="font-medium text-blue-900">Serviços</h5>
                                          <Badge variant="default" className="bg-blue-600">
                                            {category.services.length}
                                          </Badge>
                                        </div>
                                      </div>

                                      {/* Services Table */}
                                      <div className="overflow-x-auto">
                                        <table className="w-full">
                                          <thead>
                                            <tr className="bg-slate-50">
                                              <th className="text-left p-3 border-b font-medium text-slate-700">ID</th>
                                              <th className="text-left p-3 border-b font-medium text-slate-700">Nome do Serviço</th>
                                              <th className="text-left p-3 border-b font-medium text-slate-700">Preço</th>
                                              <th className="text-left p-3 border-b font-medium text-slate-700">Min/Max</th>
                                              <th className="text-left p-3 border-b font-medium text-slate-700">Tipo</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {category.services.map((service) => (
                                              <tr key={service.id} className="hover:bg-slate-50 border-b border-slate-100">
                                                <td className="p-3 text-slate-600 font-mono text-sm">{service.service}</td>
                                                <td className="p-3">
                                                  <div>
                                                    <p className="font-medium text-slate-900">{service.name}</p>
                                                    <p className="text-xs text-slate-500">{service.category}</p>
                                                  </div>
                                                </td>
                                                <td className="p-3">
                                                  <span className="font-medium text-green-600">R$ {service.rate}</span>
                                                </td>
                                                <td className="p-3 text-slate-600">
                                                  <div className="flex flex-col gap-1">
                                                    <span className="text-xs">Min: {service.min}</span>
                                                    <span className="text-xs">Max: {service.max}</span>
                                                  </div>
                                                </td>
                                                <td className="p-3">
                                                  <Badge variant="outline" className="text-xs">
                                                    {service.type}
                                                  </Badge>
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Payments Tab */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            {/* Mercado Pago Integration */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5" />
                    Mercado Pago
                  </div>
                  {mpConnected && (
                    <Badge variant="default" className="gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Conectado
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  Configure as credenciais do Mercado Pago para processar pagamentos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="mpAccessToken" className="flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      Access Token (Produção)
                    </Label>
                    <Input
                      id="mpAccessToken"
                      type="password"
                      value={mpCredentials.accessToken}
                      onChange={(e) => setMpCredentials({ ...mpCredentials, accessToken: e.target.value })}
                      placeholder="APP_USR-XXXXXXXXXXXXXXXXXXXX"
                      className="mt-1"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Token de acesso da conta Mercado Pago em produção
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="mpPublicKey" className="flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      Public Key (Produção)
                    </Label>
                    <Input
                      id="mpPublicKey"
                      type="password"
                      value={mpCredentials.publicKey}
                      onChange={(e) => setMpCredentials({ ...mpCredentials, publicKey: e.target.value })}
                      placeholder="APP_USR-XXXXXXXXXXXXXXXXXXXX"
                      className="mt-1"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Chave pública para validação no frontend
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isProduction"
                    checked={mpCredentials.isProduction}
                    onChange={(e) => setMpCredentials({ ...mpCredentials, isProduction: e.target.checked })}
                    className="rounded"
                  />
                  <Label htmlFor="isProduction" className="text-sm">
                    Modo Produção (desmarque para usar sandbox)
                  </Label>
                </div>

                <div className="flex gap-2">
                  <Button 
                    onClick={testMercadoPago}
                    disabled={isTestingMp || !mpCredentials.accessToken || !mpCredentials.publicKey}
                    className="gap-2"
                  >
                    {isTestingMp ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    Testar Conexão
                  </Button>
                  {mpConnected && (
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setMpCredentials({ accessToken: '', publicKey: '', isProduction: false })
                        setMpConnected(false)
                        localStorage.removeItem('mp-credentials')
                        setSuccess('Credenciais do Mercado Pago removidas')
                        setTimeout(() => setSuccess(''), 3000)
                      }}
                      className="gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remover
                    </Button>
                  )}
                </div>

                {mpConnected && (
                  <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      Mercado Pago configurado com sucesso! Você já pode processar pagamentos.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Paghiper Integration */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Paghiper
                  </div>
                  {paghiperConnected && (
                    <Badge variant="default" className="gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Conectado
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  Configure as credenciais do Paghiper para processar pagamentos via Pix e Boleto
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="paghiperApiKey" className="flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      API Key
                    </Label>
                    <Input
                      id="paghiperApiKey"
                      type="password"
                      value={paghiperCredentials.apiKey}
                      onChange={(e) => setPaghiperCredentials({ ...paghiperCredentials, apiKey: e.target.value })}
                      placeholder="sua_api_key_paghiper"
                      className="mt-1"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Chave de API da conta Paghiper
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="paghiperToken" className="flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      Token
                    </Label>
                    <Input
                      id="paghiperToken"
                      type="password"
                      value={paghiperCredentials.token}
                      onChange={(e) => setPaghiperCredentials({ ...paghiperCredentials, token: e.target.value })}
                      placeholder="seu_token_paghiper"
                      className="mt-1"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Token de integração da conta Paghiper
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="paghiperProduction"
                    checked={paghiperCredentials.isProduction}
                    onChange={(e) => setPaghiperCredentials({ ...paghiperCredentials, isProduction: e.target.checked })}
                    className="rounded"
                  />
                  <Label htmlFor="paghiperProduction" className="text-sm">
                    Modo Produção (desmarque para usar sandbox)
                  </Label>
                </div>

                <div className="flex gap-2">
                  <Button 
                    onClick={testPaghiper}
                    disabled={isTestingPaghiper || !paghiperCredentials.apiKey || !paghiperCredentials.token}
                    className="gap-2"
                  >
                    {isTestingPaghiper ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    Testar Conexão
                  </Button>
                  {paghiperConnected && (
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setPaghiperCredentials({ apiKey: '', token: '', isProduction: false })
                        setPaghiperConnected(false)
                        localStorage.removeItem('paghiper-credentials')
                        setSuccess('Credenciais do Paghiper removidas')
                        setTimeout(() => setSuccess(''), 3000)
                      }}
                      className="gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remover
                    </Button>
                  )}
                </div>

                {paghiperConnected && (
                  <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      Paghiper configurado com sucesso! Você já pode processar pagamentos via Pix e Boleto.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Payment Methods Status */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Gateways de Pagamento
                </CardTitle>
                <CardDescription>
                  Status das integrações de pagamento disponíveis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className={`p-4 border rounded-lg ${
                    mpConnected ? 'border-green-200 bg-green-50' : 'border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                          <Wallet className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-medium">Mercado Pago</h4>
                          <p className="text-sm text-slate-600">Pix, Cartão, Boleto</p>
                        </div>
                      </div>
                      <Badge variant={mpConnected ? "default" : "secondary"} className="gap-1">
                        {mpConnected ? (
                          <>
                            <CheckCircle className="h-3 w-3" />
                            Ativo
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-3 w-3" />
                            Inativo
                          </>
                        )}
                      </Badge>
                    </div>
                  </div>

                  <div className={`p-4 border rounded-lg ${
                    paghiperConnected ? 'border-green-200 bg-green-50' : 'border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                          <CreditCard className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-medium">Paghiper</h4>
                          <p className="text-sm text-slate-600">Pix, Boleto</p>
                        </div>
                      </div>
                      <Badge variant={paghiperConnected ? "default" : "secondary"} className="gap-1">
                        {paghiperConnected ? (
                          <>
                            <CheckCircle className="h-3 w-3" />
                            Ativo
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-3 w-3" />
                            Inativo
                          </>
                        )}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Alerts */}
        {error && (
          <Alert className="bg-red-50 border-red-200">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {success && !success.includes('Carregados') && (
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  )
}