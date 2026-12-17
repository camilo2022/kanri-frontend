import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import FileTypesService from '../../services/file_types.service'
import List from './fileTypes/List'
import Create from './fileTypes/Create'
import Edit from './fileTypes/Edit'
import FileSubtypes from './FileSubtypes'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const FileTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Archivo' })
  const [data, setData] = useState({})
  const [fileType, setFileType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setFileType('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Archivo' })
    }
    if (view.name === 'edit' && view.file_type?.id) {
      findFileType(view.file_type.id)
    }
    if (view.name === 'show' && view.file_type?.id) {
      findFileType(view.file_type.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchFileTypesRequest = useRef(0)

  const fetchFileTypes = async (params) => {
    const request = ++fetchFileTypesRequest.current
    try {
      const response = await FileTypesService.all(params)
      if (request !== fetchFileTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchFileTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchFileTypesRequest.current) setLoading(false)
    }
  }

  const createFileType = async (data) => {
    try {
      const response = await FileTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editFileType = async (id, data) => {
    try {
      const response = await FileTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findFileType = async (id) => {
    try {
      const response = await FileTypesService.find(id)
      setFileType(response.data.file_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteFileType = async (id) => {
    try {
      const response = await FileTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await FileTypesService.restore(id)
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
      const response = await AuditService.timeline('/typification/file_types', view.file_type.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Archivo' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createFileType} errors={errors} />

      case 'edit':
        return (
          <Edit
            file_type={fileType}
            onChangeView={changeView}
            onSubmit={editFileType}
            errors={errors}
          />
        )

      case 'show':
        return <FileSubtypes file_type_id={fileType.id} />

      default:
        return (
          <List
            errors={errors}
            data={data}
            loading={loading}
            fetchFileTypes={fetchFileTypes}
            onChangeView={changeView}
            deleteFileType={deleteFileType}
            restore={restore}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default FileTypes
