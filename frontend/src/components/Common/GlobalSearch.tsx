import {
  Badge,
  Box,
  Flex,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  Text,
  useColorModeValue,
} from "@chakra-ui/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { FaSearch } from "react-icons/fa"

import { ItemsService, type UserPublic, UsersService } from "../../client"

type SearchResult = {
  id: string
  title: string
  description: string
  category: "Page" | "Item" | "User"
  path: string
}

const matchesQuery = (
  query: string,
  values: Array<number | string | null | undefined>,
) => {
  return values.some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(query),
  )
}

const GlobalSearch = () => {
  const [query, setQuery] = useState("")
  const [isFocused, setIsFocused] = useState(false)
  const queryClient = useQueryClient()
  const currentUser = queryClient.getQueryData<UserPublic>(["currentUser"])
  const normalizedQuery = query.trim().toLowerCase()
  const hasQuery = normalizedQuery.length > 0

  const resultsBg = useColorModeValue("white", "ui.darkSlate")
  const resultHoverBg = useColorModeValue("gray.50", "whiteAlpha.100")
  const borderColor = useColorModeValue("gray.200", "whiteAlpha.300")
  const dimColor = useColorModeValue("gray.600", "gray.400")

  const itemsQuery = useQuery({
    queryKey: ["items"],
    queryFn: () => ItemsService.readItems({}),
    enabled: hasQuery,
    staleTime: 30_000,
  })

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: () => UsersService.readUsers({}),
    enabled: hasQuery && Boolean(currentUser?.is_superuser),
    staleTime: 30_000,
  })

  const results = useMemo<SearchResult[]>(() => {
    if (!hasQuery) {
      return []
    }

    const pageResults: SearchResult[] = [
      {
        id: "page-dashboard",
        title: "Dashboard",
        description: "Overview and account summary",
        category: "Page",
        path: "/",
      },
      {
        id: "page-items",
        title: "Items",
        description: "Browse and manage item records",
        category: "Page",
        path: "/items",
      },
      {
        id: "page-settings",
        title: "User Settings",
        description: "Profile, password, appearance, and account controls",
        category: "Page",
        path: "/settings",
      },
    ]

    if (currentUser?.is_superuser) {
      pageResults.push({
        id: "page-admin",
        title: "Admin",
        description: "Manage users, roles, and account status",
        category: "Page",
        path: "/admin",
      })
    }

    const matchingPages = pageResults.filter((page) =>
      matchesQuery(normalizedQuery, [page.title, page.description, page.path]),
    )

    const matchingItems =
      itemsQuery.data?.data
        .filter((item) =>
          matchesQuery(normalizedQuery, [
            item.id,
            item.title,
            item.description,
          ]),
        )
        .map((item) => ({
          id: `item-${item.id}`,
          title: item.title,
          description: item.description || `Item #${item.id}`,
          category: "Item" as const,
          path: "/items",
        })) ?? []

    const matchingUsers =
      usersQuery.data?.data
        .filter((user) =>
          matchesQuery(normalizedQuery, [
            user.id,
            user.full_name,
            user.email,
            user.is_superuser ? "Superuser" : "User",
            user.is_active ? "Active" : "Inactive",
          ]),
        )
        .map((user) => ({
          id: `user-${user.id}`,
          title: user.full_name || user.email,
          description: `${user.email} - ${
            user.is_superuser ? "Superuser" : "User"
          }`,
          category: "User" as const,
          path: "/admin",
        })) ?? []

    return [...matchingPages, ...matchingItems, ...matchingUsers].slice(0, 8)
  }, [
    currentUser?.is_superuser,
    hasQuery,
    itemsQuery.data?.data,
    normalizedQuery,
    usersQuery.data?.data,
  ])

  const isLoading = hasQuery && (itemsQuery.isFetching || usersQuery.isFetching)
  const showResults = isFocused && hasQuery

  return (
    <Box position="relative" w={{ base: "100%", md: "sm" }}>
      <InputGroup>
        <InputLeftElement pointerEvents="none">
          <Icon as={FaSearch} color="ui.dim" />
        </InputLeftElement>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            window.setTimeout(() => setIsFocused(false), 120)
          }}
          type="search"
          placeholder="Search pages, items, users"
          fontSize={{ base: "sm", md: "inherit" }}
          borderRadius="8px"
          aria-label="Global search"
        />
      </InputGroup>

      {showResults && (
        <Box
          position="absolute"
          top="calc(100% + 8px)"
          left={0}
          right={0}
          bg={resultsBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="8px"
          boxShadow="lg"
          maxH="320px"
          overflowY="auto"
          zIndex={20}
        >
          {results.map((result) => (
            <Flex
              key={result.id}
              as={Link}
              to={result.path}
              direction="column"
              gap={1}
              px={3}
              py={2}
              _hover={{ bg: resultHoverBg, textDecoration: "none" }}
              onClick={() => {
                setQuery("")
                setIsFocused(false)
              }}
            >
              <Flex align="center" justify="space-between" gap={3}>
                <Text fontWeight="semibold" noOfLines={1}>
                  {result.title}
                </Text>
                <Badge colorScheme="teal" flexShrink={0}>
                  {result.category}
                </Badge>
              </Flex>
              <Text color={dimColor} fontSize="sm" noOfLines={1}>
                {result.description}
              </Text>
            </Flex>
          ))}

          {results.length === 0 && (
            <Flex align="center" gap={2} px={3} py={3} color={dimColor}>
              {isLoading && <Spinner size="sm" />}
              <Text fontSize="sm">
                {isLoading ? "Searching..." : "No matching results"}
              </Text>
            </Flex>
          )}
        </Box>
      )}
    </Box>
  )
}

export default GlobalSearch
