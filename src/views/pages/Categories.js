import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import CategoriesService from '../../services/categories.service'
import List from './categories/List'
import Create from './categories/Create'
import Edit from './categories/Edit'
import Subcategories from './Subcategories'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Categories = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Categorías' })
  const [data, setData] = useState({})
  const [category, setCategory] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.category?.id) {
      findCategory(view.category.id)
    }
    setLoading(true)
    setCategory('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Categorías' })
    }
    if (view.name === 'show' && view.category?.id) {
      findCategory(view.category.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchCategoriesRequest = useRef(0)

  const fetchCategories = async (params) => {
    const request = ++fetchCategoriesRequest.current
    try {
      const response = await CategoriesService.all(params)
      if (request !== fetchCategoriesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchCategoriesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchCategoriesRequest.current) setLoading(false)
    }
  }

  const createCategory = async (data) => {
    try {
      const response = await CategoriesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editCategory = async (id, data) => {
    try {
      const response = await CategoriesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findCategory = async (id) => {
    try {
      const response = await CategoriesService.find(id)
      setCategory(response.data.category)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteCategory = async (id) => {
    try {
      const response = await CategoriesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await CategoriesService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/categorization/categories', view.category.id, {
        page,
        per_page: 20,
      })
      setTimeline((prev) => ({
        audits: page === 1 ? response.data.audits : [...prev.audits, ...response.data.audits],
        pagination: response.data.meta.pagination,
      }))
    } catch (error) {
      setErrors(error)
    } finally {
      setLoading(false)
    }
  }

  const renderView = () => {
    switch (view.name) {
      case 'timeline':
        return (
          <AuditTimeline
            timeline={timeline}
            loading={loading}
            errors={errors}
            fetchTimeline={fetchTimeline}
            onBack={() => changeView({ name: 'list', title: 'Listar Categorías' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createCategory} errors={errors} />

      case 'edit':
        return (
          <Edit
            category={category}
            onChangeView={changeView}
            onSubmit={editCategory}
            errors={errors}
          />
        )

      case 'show':
        return <Subcategories category={category} />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchCategories={fetchCategories}
            onChangeView={changeView}
            deleteCategory={deleteCategory}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Categories
